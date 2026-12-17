import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  ACTIVITY_PROPERTY,
  EMAIL_TO,
  HUBSPOT_PORTAL_ID,
  NOTIFICATION_TARGET,
  SLACK_CHANNEL,
} from "./config.ts";
import {
  dealRows,
  formatReport,
  groupDealsByOwner,
  isClosedDeal,
  isStaleDeal,
  type DealRow,
} from "./lib/stale-deals.ts";

const sdk = createZapierSdk();

const DAY_MS = 24 * 60 * 60 * 1000;
// Deals with no activity longer than this count as stale.
const STALE_DAYS = 14;
// HubSpot rate limits bite large portals; cap how many deals one run loads (shape card, live Zaps Dec 2026).
const MAX_DEALS_PER_RUN = 100;
const HUBSPOT_SEARCH_RETRY_DELAY_SECONDS = 60;

// Properties returned on each deal row. The activity property name comes from config.
const DEAL_PROPERTIES = [
  "dealname",
  "dealstage",
  "hubspot_owner_id",
  "amount",
  "closedate",
];

// The weekly schedule trigger sends nothing the zap reads; the schema only checks that the input parses.
const InputSchema = z.object({}).loose();

const OwnerSchema = z
  .object({
    firstName: z.string().optional(),
    lastName: z.string().optional(),
    email: z.string().optional(),
  })
  .loose();

function ownerLabel(ownerId: string, row: z.infer<typeof OwnerSchema>): string {
  const name = [row.firstName, row.lastName].filter(Boolean).join(" ").trim();
  if (name) {
    return name;
  }
  if (row.email) {
    return row.email;
  }
  if (ownerId === "unassigned") {
    return "Unassigned";
  }
  return `Owner ${ownerId}`;
}

const workflow = defineDurable(
  "send-weekly-stale-hubspot-deals-to-slack-or-email",
  async (ctx) => {
    InputSchema.parse({});

    const cutoffMs = Date.now() - STALE_DAYS * DAY_MS;

    const search = await ctx.step("find-open-deals", async () =>
      sdk.runAction({
        appKey: "hubspot",
        actionType: "search",
        actionKey: "deal_crmSearch",
        connection: "hubspot",
        retryDelaySeconds: HUBSPOT_SEARCH_RETRY_DELAY_SECONDS,
        inputs: {
          properties_to_retrieve: [...DEAL_PROPERTIES, ACTIVITY_PROPERTY],
          first_search_property_name: "hs_is_closed",
          first_search_property_value: "false",
        },
      }),
    );

    const collected: DealRow[] = [];
    let capped = false;

    for (const deal of dealRows(search.data)) {
      if (collected.length >= MAX_DEALS_PER_RUN) {
        capped = true;
        break;
      }
      if (isClosedDeal(deal)) {
        continue;
      }
      if (isStaleDeal(deal, ACTIVITY_PROPERTY, cutoffMs)) {
        collected.push(deal);
      }
    }

    const dealsByOwner = groupDealsByOwner(collected);
    const ownerIds = [...dealsByOwner.keys()];
    const ownerLabels = new Map<string, string>();

    for (const ownerId of ownerIds) {
      if (ownerId === "unassigned") {
        ownerLabels.set(ownerId, "Unassigned");
        continue;
      }
      const ownerResult = await ctx.step(`get-owner-${ownerId}`, async () =>
        sdk.runAction({
          appKey: "hubspot",
          actionType: "search",
          actionKey: "get_owner_by_id",
          connection: "hubspot",
          inputs: { owner_id: ownerId },
        }),
      );
      const ownerRow = (ownerResult.data[0] ?? {}) as z.infer<
        typeof OwnerSchema
      >;
      ownerLabels.set(ownerId, ownerLabel(ownerId, ownerRow));
    }

    const report =
      collected.length === 0
        ? `*Weekly stale HubSpot deals* (no activity in ${STALE_DAYS} days)\n\nNo open deals crossed the ${STALE_DAYS}-day activity threshold this week.`
        : formatReport({
            staleDays: STALE_DAYS,
            portalId: HUBSPOT_PORTAL_ID,
            activityProperty: ACTIVITY_PROPERTY,
            ownerLabels,
            dealsByOwner,
            capped,
          });

    const target = NOTIFICATION_TARGET.trim().toLowerCase();

    if (target === "slack") {
      const post = await ctx.step("post-stale-deal-list-to-slack", async () =>
        sdk.runAction({
          appKey: "slack",
          actionType: "write",
          actionKey: "channel_message",
          connection: "slack",
          inputs: {
            channel: SLACK_CHANNEL,
            text: report,
            as_bot: "yes",
            unfurl: "no",
            link_names: "yes",
          },
        }),
      );

      return {
        delivery: "slack",
        staleCount: collected.length,
        capped,
        message: post.data?.[0] ?? null,
      };
    }

    if (target !== "email") {
      return {
        skipped: true,
        reason: "unknown-notification-target",
        staleCount: collected.length,
      };
    }

    const email = await ctx.step("email-stale-deal-list", async () =>
      sdk.runAction({
        appKey: "gmail",
        actionType: "write",
        actionKey: "message",
        connection: "gmail",
        inputs: {
          to: [EMAIL_TO],
          subject: `Weekly stale HubSpot deals (${collected.length})`,
          body: report.replace(/\*/g, ""),
          body_type: "plain",
        },
      }),
    );

    return {
      delivery: "email",
      staleCount: collected.length,
      capped,
      message: email.data?.[0] ?? null,
    };
  },
);

export default workflow;
