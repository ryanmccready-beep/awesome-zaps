import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  REQUIRED_LABELS,
  SLACK_BOT_ICON,
  SLACK_BOT_NAME,
  SLACK_CHANNEL,
} from "./config.ts";
import {
  eventWantsPost,
  gitlabEvent,
  hasAllLabels,
  mentionsMr,
  namedMergeRequest,
  parseRequiredLabels,
  postText,
  slimFromGitlabApi,
} from "./lib/gitlab-webhook.ts";

const sdk = createZapierSdk();

const HISTORY_DAYS = 7;
// One Slack history page per durable step; see HISTORY_PAGES waits in the handler.
const HISTORY_PAGES = 3;
const PAGE_WAIT_SECONDS = 3;

const InputSchema = z.object({}).loose();

type Json = Record<string, unknown>;

const SlackHistorySchema = z
  .object({
    ok: z.boolean(),
    error: z.string().optional(),
    has_more: z.boolean().optional(),
    messages: z
      .array(
        z
          .object({
            text: z.string().optional(),
            bot_id: z.string().optional(),
            subtype: z.string().optional(),
          })
          .loose(),
      )
      .default([]),
    response_metadata: z
      .object({ next_cursor: z.string().optional() })
      .loose()
      .optional(),
  })
  .loose();

async function readMergeRequest(projectId: string, iid: string): Promise<Json> {
  const response = await sdk.fetch(
    `https://gitlab.com/api/v4/projects/${projectId}/merge_requests/${iid}`,
    { connection: "gitlab" },
  );
  if (!response.ok) {
    throw new Error(`GitLab read failed with HTTP ${response.status}`);
  }
  const body = (await response.json()) as unknown;
  if (body === null || typeof body !== "object") {
    throw new Error("GitLab read returned no merge request body");
  }
  return body as Json;
}

async function readSlackHistoryPage(
  oldest: string,
  cursor: string,
): Promise<z.infer<typeof SlackHistorySchema>> {
  const params = new URLSearchParams({
    channel: SLACK_CHANNEL,
    oldest,
    limit: "200",
  });
  if (cursor) params.set("cursor", cursor);
  const response = await sdk.fetch(
    `https://slack.com/api/conversations.history?${params}`,
    { connection: "slack" },
  );
  if (!response.ok) {
    throw new Error(`Slack history failed with HTTP ${response.status}`);
  }
  const body = SlackHistorySchema.parse(await response.json());
  if (!body.ok) {
    throw new Error(`Slack history failed: ${body.error ?? "unknown"}`);
  }
  return body;
}

const workflow = defineDurable(
  "post-ready-labelled-gitlab-merge-requests-to-slack",
  async (ctx, rawInput) => {
    const input = InputSchema.parse(
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput,
    );
    const required = parseRequiredLabels(REQUIRED_LABELS);
    if (required.length === 0) {
      return { skipped: true, reason: "no-required-labels-configured" };
    }

    const event = gitlabEvent(input);
    if (!event) {
      return { skipped: true, reason: "no-gitlab-webhook-event" };
    }
    if (!eventWantsPost(event, required)) {
      return { skipped: true, reason: "event-not-a-newly-ready-labelled-mr" };
    }

    const named = namedMergeRequest(event);
    if (!named) {
      return { skipped: true, reason: "event-names-no-merge-request" };
    }

    const fresh = await ctx.step(
      `read-merge-request-${named.projectId}-${named.iid}`,
      async () => readMergeRequest(named.projectId, named.iid),
    );
    const mr = slimFromGitlabApi(fresh);
    if (
      !mr ||
      mr.draft ||
      mr.state !== "opened" ||
      !hasAllLabels(mr.labels, required)
    ) {
      return {
        skipped: true,
        reason: "merge-request-not-ready-or-labelled-after-reread",
      };
    }

    const nowSec = await ctx.step("read-history-window", async () =>
      Math.floor(Date.now() / 1000),
    );
    const oldest = String(nowSec - HISTORY_DAYS * 86_400);
    const messages: { text: string; bot: boolean }[] = [];
    let cursor = "";
    for (let page = 0; page < HISTORY_PAGES; page++) {
      if (page > 0) {
        await ctx.wait(
          `wait-before-slack-history-page-${page}`,
          PAGE_WAIT_SECONDS,
        );
      }
      const history = await ctx.step({
        name: `read-slack-history-page-${page}`,
        retryDelaySeconds: 60,
        run: async () => readSlackHistoryPage(oldest, cursor),
      });
      for (const message of history.messages) {
        messages.push({
          text: String(message.text ?? ""),
          bot: Boolean(message.bot_id || message.subtype === "bot_message"),
        });
      }
      cursor = String(history.response_metadata?.next_cursor ?? "");
      if (history.has_more !== true || !cursor) break;
    }

    const duplicate = messages.some((message) =>
      mentionsMr(message.text, mr.webUrl),
    );
    if (duplicate) {
      return {
        skipped: true,
        reason: "merge-request-link-already-in-channel-history",
        webUrl: mr.webUrl,
      };
    }

    const text = postText(mr);
    const post = await ctx.step(
      `post-merge-request-${named.projectId}-${named.iid}`,
      async () =>
        sdk.runAction({
          appKey: "slack",
          actionType: "write",
          actionKey: "channel_message",
          connection: "slack",
          inputs: {
            channel: SLACK_CHANNEL,
            text,
            username: SLACK_BOT_NAME,
            icon: SLACK_BOT_ICON,
            as_bot: "yes",
            link_names: "no",
            add_edit_link: "no",
            unfurl: "no",
          },
        }),
    );

    const sent = post.data?.[0] as
      { ts?: string; message?: { permalink?: string } } | undefined;
    return {
      posted: true,
      webUrl: mr.webUrl,
      ts: sent?.ts ?? null,
      permalink: sent?.message?.permalink ?? null,
    };
  },
);

export default workflow;
