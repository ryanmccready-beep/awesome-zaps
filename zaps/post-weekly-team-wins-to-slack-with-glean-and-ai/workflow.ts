import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  AI_AUTHENTICATION_ID,
  AI_MODEL_ID,
  GLEAN_PAGE_SIZE,
  RECAP_INSTRUCTIONS,
  SLACK_CHANNEL,
  TEAM_LABEL,
  TEAM_MEMBER_NAMES,
  WIN_KEYWORDS,
} from "./config.ts";
import {
  buildGleanQuery,
  flattenGleanSearchPayload,
  hitsSince,
} from "./lib/glean-hits.ts";

const sdk = createZapierSdk();

const DAY_MS = 24 * 60 * 60 * 1000;

const InputSchema = z.object({}).loose();

const GleanEnvelopeSchema = z
  .object({
    results: z
      .array(
        z
          .object({
            results: z.array(z.object({}).loose()).optional(),
            totalResults: z.number().optional(),
          })
          .loose(),
      )
      .optional(),
  })
  .loose();

function weekStart(now: Date): Date {
  const daysSinceMonday = (now.getUTCDay() + 6) % 7;
  const start = new Date(now.getTime() - daysSinceMonday * DAY_MS);
  start.setUTCHours(0, 0, 0, 0);
  return start;
}

const day = (date: Date) => date.toISOString().slice(0, 10);

const workflow = defineDurable(
  "post-weekly-team-wins-to-slack-with-glean-and-ai",
  async (ctx, rawInput) => {
    InputSchema.parse(
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput,
    );

    const week = await ctx.step("set-week", async () => {
      const now = new Date();
      const start = weekStart(now);
      return {
        now: now.toISOString(),
        startLabel: day(start),
        endLabel: day(now),
        weekStart: start.toISOString(),
      };
    });

    const query = buildGleanQuery(TEAM_MEMBER_NAMES, WIN_KEYWORDS);

    const rawHits = await ctx.step("search-glean-for-wins", async () => {
      const result = await sdk.runAction({
        appKey: "glean",
        actionType: "search",
        actionKey: "search",
        connection: "glean",
        timeoutSeconds: 120,
        inputs: {
          query,
          pageSize: GLEAN_PAGE_SIZE,
          useAdvancedFields: "false",
        },
      });
      return GleanEnvelopeSchema.parse(result.data[0] ?? {});
    });

    const hits = await ctx.step("filter-hits-to-this-week", async () => {
      const flattened = flattenGleanSearchPayload(rawHits);
      return hitsSince(flattened, new Date(week.weekStart), new Date(week.now));
    });

    const recap = await ctx.step("write-wins-recap", async () => {
      const result = await sdk.runAction({
        appKey: "ai",
        actionType: "write",
        actionKey: "get_completion",
        timeoutSeconds: 180,
        inputs: {
          model_id: AI_MODEL_ID,
          authentication_id: AI_AUTHENTICATION_ID,
          instructions: `${RECAP_INSTRUCTIONS}\n\nTeam label: ${TEAM_LABEL}\nTeammates to credit: ${TEAM_MEMBER_NAMES}`,
          inputFields: {
            week_of: `${week.startLabel} to ${week.endLabel}`,
            glean_query: query,
            glean_hits: JSON.stringify(hits),
          },
          includeWorkflowData: false,
          outputFields: [
            {
              name: "recap",
              description: "The weekly team wins recap as one Slack message.",
              type: "text",
              isRequired: true,
            },
          ],
        },
      });
      const output = result.data[0] as { recap?: string } | undefined;
      return (output?.recap ?? "").trim();
    });

    if (!recap) {
      throw new Error("AI by Zapier returned no recap");
    }

    const toPerson = /^[UW][A-Z0-9]+$/.test(SLACK_CHANNEL);
    const posted = await ctx.step("post-wins-recap", async () =>
      sdk.runAction({
        appKey: "slack",
        actionType: "write",
        actionKey: toPerson ? "direct_message" : "channel_message",
        connection: "slack",
        inputs: {
          channel: SLACK_CHANNEL,
          text: recap,
          as_bot: "no",
          unfurl: "no",
          add_edit_link: "no",
        },
      }),
    );

    return {
      query,
      read: { glean: hits.length },
      posted: posted.data[0] ?? null,
    };
  },
);

export default workflow;
