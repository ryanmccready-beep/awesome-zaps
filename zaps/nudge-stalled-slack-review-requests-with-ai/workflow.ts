import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  AI_AUTHENTICATION_ID,
  AI_MODEL_ID,
  LOOKBACK_DAYS,
  NUDGE_INSTRUCTIONS,
  QUIET_HOURS,
  REVIEW_WORDS,
  SEARCH_IN,
  SEARCH_PAGES,
} from "./config.ts";

const sdk = createZapierSdk();

const DAY_MS = 24 * 60 * 60 * 1000;
const STATES = ["Done", "Not due yet", "Waiting on you", "Stalled"];

// The daily schedule trigger sends nothing the zap reads; the schema only checks that the input parses.
const InputSchema = z.object({}).loose();

const AuthSchema = z
  .object({
    ok: z.boolean(),
    error: z.string().optional(),
    user_id: z.string().optional(),
  })
  .loose();

const SearchSchema = z
  .object({
    ok: z.boolean(),
    error: z.string().optional(),
    messages: z
      .object({
        matches: z
          .array(
            z
              .object({
                ts: z.string(),
                text: z.string().default(""),
                permalink: z.string().default(""),
                channel: z
                  .object({
                    id: z.string(),
                    is_im: z.boolean().optional(),
                    is_mpim: z.boolean().optional(),
                  })
                  .loose(),
              })
              .loose(),
          )
          .default([]),
        paging: z
          .object({ pages: z.number().default(1) })
          .loose()
          .optional(),
      })
      .loose()
      .optional(),
  })
  .loose();

const RepliesSchema = z
  .object({
    ok: z.boolean(),
    error: z.string().optional(),
    messages: z
      .array(
        z
          .object({
            ts: z.string(),
            user: z.string().optional(),
            username: z.string().optional(),
            text: z.string().default(""),
          })
          .loose(),
      )
      .default([]),
  })
  .loose();

async function slackGet(path: string): Promise<unknown> {
  const response = await sdk.fetch(`https://slack.com/api/${path}`, {
    connection: "slack",
  });
  if (!response.ok) {
    throw new Error(`Slack returned ${response.status} for ${path}`);
  }
  return response.json();
}

// The AI works out deadlines like "by Friday" from these, so each one carries its weekday.
function when(seconds: number): string {
  return new Date(seconds * 1000).toUTCString();
}

function threadOf(permalink: string): string | undefined {
  return /[?&]thread_ts=(\d+\.\d+)/.exec(permalink)?.[1];
}

function mentionsReview(text: string): boolean {
  const lower = text.toLowerCase();
  return REVIEW_WORDS.some((word) => lower.includes(word));
}

const workflow = defineDurable(
  "nudge-stalled-slack-review-requests-with-ai",
  async (ctx, rawInput) => {
    InputSchema.parse(
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput,
    );

    const window = await ctx.step("set-window", async () => {
      const now = Date.now();
      return {
        now: when(now / 1000),
        cutoff: (now - LOOKBACK_DAYS * DAY_MS) / 1000,
        quietSince: (now - QUIET_HOURS * 60 * 60 * 1000) / 1000,
        // Slack searches "after" a date, so give it the day before the cutoff.
        after: new Date(now - (LOOKBACK_DAYS + 1) * DAY_MS)
          .toISOString()
          .slice(0, 10),
      };
    });

    const me = await ctx.step("find-me", async () => {
      const body = AuthSchema.parse(await slackGet("auth.test"));
      if (!body.ok || !body.user_id) {
        throw new Error(`Slack couldn't identify the user: ${body.error}`);
      }
      return body.user_id;
    });

    // One step per page. Slack allows each app about 20 searches a minute per workspace, shared by every zap on
    // Zapier's Slack app there, so pages are spaced out and a rate-limited page waits a minute to try again.
    const query = `from:me after:${window.after} ${SEARCH_IN}`.trim();
    const requests: { channel: string; ts: string; text: string }[] = [];
    for (let page = 1; page <= SEARCH_PAGES; page++) {
      if (page > 1) {
        await ctx.wait(`pause-search-${page}`, 3);
      }
      const result = await ctx.step({
        name: `search-my-messages-${page}`,
        retryDelaySeconds: 60,
        run: async () => {
          const body = SearchSchema.parse(
            await slackGet(
              `search.messages?query=${encodeURIComponent(query)}&count=100&page=${page}&sort=timestamp`,
            ),
          );
          if (!body.ok) {
            throw new Error(`Slack search failed: ${body.error}`);
          }
          return {
            // Only a thread's first message can be a request. A reply's link carries its parent's thread_ts, and a
            // first message with replies carries its own. Slack won't read DM threads through Zapier's connection, so
            // DMs are left out.
            matches: (body.messages?.matches ?? [])
              .filter(
                (m) =>
                  !m.channel.is_im &&
                  !m.channel.is_mpim &&
                  (threadOf(m.permalink) ?? m.ts) === m.ts &&
                  Number(m.ts) >= window.cutoff &&
                  mentionsReview(m.text),
              )
              .map((m) => ({ channel: m.channel.id, ts: m.ts, text: m.text })),
            pages: body.messages?.paging?.pages ?? 1,
          };
        },
      });
      requests.push(...result.matches);
      if (page >= result.pages) {
        break;
      }
    }

    const outcomes: { channel: string; ts: string; outcome: string }[] = [];

    for (const request of requests) {
      const id = `${request.channel}-${request.ts.replace(".", "")}`;
      const record = (outcome: string) =>
        outcomes.push({ channel: request.channel, ts: request.ts, outcome });

      const thread = await ctx.step({
        name: `read-thread-${id}`,
        retryDelaySeconds: 60,
        run: async () => {
          const body = RepliesSchema.parse(
            await slackGet(
              `conversations.replies?channel=${request.channel}&ts=${request.ts}&limit=200`,
            ),
          );
          if (!body.ok) {
            throw new Error(`Slack couldn't read the thread: ${body.error}`);
          }
          // Bot replies, like a form or another Zap answering, carry a username instead of a user.
          return body.messages.map(({ ts, user, username, text }) => ({
            ts,
            user: user ?? "",
            author:
              user === me
                ? "the user"
                : user
                  ? `<@${user}>`
                  : (username ?? "a bot"),
            text: text.slice(0, 600),
          }));
        },
      });

      const last = thread[thread.length - 1];
      if (!last || Number(last.ts) > window.quietSince) {
        record("recent-activity");
        continue;
      }
      // The user already followed up and nobody has answered since, which includes this zap's own nudge.
      if (thread.length > 1 && last.user === me) {
        record("already-followed-up");
        continue;
      }

      const verdict = await ctx.step(`judge-thread-${id}`, async () => {
        const result = await sdk.runAction({
          appKey: "ai",
          actionType: "write",
          actionKey: "get_completion",
          inputs: {
            model_id: AI_MODEL_ID,
            authentication_id: AI_AUTHENTICATION_ID,
            instructions: NUDGE_INSTRUCTIONS,
            inputFields: {
              now: window.now,
              request: `${when(Number(request.ts))}: ${request.text.slice(0, 1500)}`,
              replies:
                thread
                  .slice(1)
                  .map((m) => `${when(Number(m.ts))} ${m.author}: ${m.text}`)
                  .join("\n") || "(no replies)",
            },
            includeWorkflowData: false,
            outputFields: [
              {
                name: "is_review_request",
                type: "category_single",
                options: ["Yes", "No"],
                isRequired: true,
              },
              {
                name: "state",
                type: "category_single",
                options: STATES,
                isRequired: true,
              },
              { name: "nudge", type: "text", isRequired: false },
            ],
          },
        });
        const output = (result.data[0] ?? {}) as Record<string, unknown>;
        return {
          review: String(output.is_review_request ?? "") === "Yes",
          state: String(output.state ?? ""),
          nudge: String(output.nudge ?? "").trim(),
        };
      });

      if (!verdict.review) {
        record("not-a-review-request");
        continue;
      }
      if (verdict.state !== "Stalled" || !verdict.nudge) {
        record(verdict.state);
        continue;
      }

      // People tagged in the request who never replied aren't following the thread, so the nudge tags them.
      const repliers = new Set(thread.slice(1).map((m) => m.user));
      const tags = [...request.text.matchAll(/<@([UW][A-Z0-9]+)>/g)]
        .map((match) => match[1])
        .filter(
          (user, i, all) =>
            user !== me && !repliers.has(user) && all.indexOf(user) === i,
        )
        .map((user) => `<@${user}>`);

      await ctx.step(`post-nudge-${id}`, async () =>
        sdk.runAction({
          appKey: "slack",
          actionType: "write",
          actionKey: "channel_message",
          connection: "slack",
          inputs: {
            channel: request.channel,
            thread_ts: request.ts,
            text: [...tags, verdict.nudge].join(" "),
            as_bot: "no",
            unfurl: "no",
            add_edit_link: "no",
            add_app_to_channel: "no",
          },
        }),
      );
      record(`nudged: ${verdict.nudge}`);
    }

    return { checked: requests.length, outcomes };
  },
);

export default workflow;
