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
// Find Deal returns one deal, so the list comes from HubSpot's search API, which pages 100 rows at a time.
const DEAL_SEARCH_URL = "https://api.hubapi.com/crm/v3/objects/deals/search";
const SEARCH_PAGE_SIZE = 100;

const SearchPageSchema = z
  .object({
    total: z.number().optional(),
    results: z.array(
      z
        .object({
          id: z.string(),
          properties: z
            .record(z.string(), z.string().nullable())
            .optional()
            .default({}),
        })
        .loose(),
    ),
    paging: z
      .object({ next: z.object({ after: z.string() }).optional() })
      .optional(),
  })
  .loose();

// Open deals whose last activity is before the cutoff, plus open deals with no activity on file.
function staleDealFilterGroups(cutoffMs: number) {
  const open = { propertyName: "hs_is_closed", operator: "EQ", value: "false" };
  return [
    {
      filters: [
        open,
        {
          propertyName: ACTIVITY_PROPERTY,
          operator: "LT",
          value: String(cutoffMs),
        },
      ],
    },
    {
      filters: [
        open,
        { propertyName: ACTIVITY_PROPERTY, operator: "NOT_HAS_PROPERTY" },
      ],
    },
  ];
}

function dealRow(
  result: z.infer<typeof SearchPageSchema>["results"][number],
): DealRow {
  const row: DealRow = { hs_object_id: result.id };
  for (const [key, val] of Object.entries(result.properties)) {
    if (val != null) row[key] = val;
  }
  return row;
}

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

    // A durable workflow may only read the clock inside a step.
    const cutoffMs = await ctx.step(
      "stale-cutoff",
      async () => Date.now() - STALE_DAYS * DAY_MS,
    );

    const collected: DealRow[] = [];
    let total = 0;
    let after: string | undefined;
    let page = 0;

    do {
      const cursor = after;
      const result = await ctx.step(
        `find-stale-deals-page-${page}`,
        async () => {
          const response = await sdk.fetch(DEAL_SEARCH_URL, {
            connection: "hubspot",
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              filterGroups: staleDealFilterGroups(cutoffMs),
              properties: [...DEAL_PROPERTIES, ACTIVITY_PROPERTY],
              sorts: [
                { propertyName: ACTIVITY_PROPERTY, direction: "ASCENDING" },
              ],
              limit: SEARCH_PAGE_SIZE,
              ...(cursor ? { after: cursor } : {}),
            }),
          });
          if (!response.ok) {
            throw new Error(`HubSpot deal search returned ${response.status}`);
          }
          return SearchPageSchema.parse(await response.json());
        },
      );
      total = result.total ?? total;
      for (const deal of result.results.map(dealRow)) {
        if (collected.length >= MAX_DEALS_PER_RUN) {
          break;
        }
        if (
          !isClosedDeal(deal) &&
          isStaleDeal(deal, ACTIVITY_PROPERTY, cutoffMs)
        ) {
          collected.push(deal);
        }
      }
      after = result.paging?.next?.after;
      page += 1;
    } while (after && collected.length < MAX_DEALS_PER_RUN);

    const capped = total > collected.length;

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

    // formatReport formats dates, so it runs in a step too.
    const report =
      collected.length === 0
        ? `*Weekly stale HubSpot deals* (no activity in ${STALE_DAYS} days)\n\nNo open deals crossed the ${STALE_DAYS}-day activity threshold this week.`
        : await ctx.step("format-report", async () =>
            formatReport({
              staleDays: STALE_DAYS,
              portalId: HUBSPOT_PORTAL_ID,
              activityProperty: ACTIVITY_PROPERTY,
              ownerLabels,
              dealsByOwner,
              capped,
            }),
          );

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
