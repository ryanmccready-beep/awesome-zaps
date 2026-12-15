import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  BUDGET_AMOUNT_COLUMN,
  BUDGET_CAMPAIGN_COLUMN,
  BUDGET_WORKSHEET_ID,
  CURRENCY,
  REPORT_EMAIL,
  SPEND_AMOUNT_COLUMN,
  SPEND_CAMPAIGN_COLUMN,
  SPEND_DATE_COLUMN,
  SPEND_WORKSHEET_ID,
  SPREADSHEET_ID,
  TIMEZONE,
} from "./config.ts";

const sdk = createZapierSdk();

// The most rows Google Sheets returns in one read. A daily log passes it within months, so the spend tab is read a
// page at a time.
const PAGE_SIZE = 1500;

// The weekly schedule trigger sends nothing the zap reads; the schema only checks that the input parses.
const InputSchema = z.object({}).loose();

const RowsSchema = z
  .object({ rows: z.array(z.array(z.unknown())).default([]) })
  .loose();

type Campaign = { name: string; spend: number; budget: number | null };

const columnIndex = (letter: string) => letter.toUpperCase().charCodeAt(0) - 65;

const cell = (row: unknown[], letter: string) =>
  String(row[columnIndex(letter)] ?? "").trim();

// Campaign names are matched across the two tabs without regard to case or spacing.
const campaignKey = (name: string) => name.toLowerCase().replace(/\s+/g, " ");

// Strips currency symbols and thousands separators, so "$1,234.50" reads as 1234.5.
const amount = (text: string) => {
  const cleaned = text.replace(/[^0-9.-]/g, "");
  return cleaned === "" ? null : Number(cleaned);
};

const pad = (value: string) => value.padStart(2, "0");

// A sheet date as YYYY-MM-DD, from 2026-12-07 or Google Sheets' US format 12/7/2026. The durable runtime blocks
// Date outside a step, so the two formats are read by pattern; any other date is null and its row is skipped.
const dayOf = (text: string) => {
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})\b/.exec(text);
  if (iso) return `${iso[1]}-${pad(iso[2] ?? "")}-${pad(iso[3] ?? "")}`;
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})\b/.exec(text);
  if (us) return `${us[3]}-${pad(us[1] ?? "")}-${pad(us[2] ?? "")}`;
  return null;
};

const money = (value: number) =>
  value.toLocaleString("en-US", { style: "currency", currency: CURRENCY });

const workflow = defineDurable(
  "email-weekly-ad-spend-by-campaign-from-google-sheets",
  async (ctx, rawInput) => {
    InputSchema.parse(
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput,
    );

    // Last week runs Monday to Sunday in TIMEZONE, ending the day before this week's Monday.
    const week = await ctx.step("capture-last-week", async () => {
      const today = new Intl.DateTimeFormat("en-CA", {
        timeZone: TIMEZONE,
      }).format(new Date());
      const noon = new Date(`${today}T12:00:00Z`);
      const daysSinceMonday = (noon.getUTCDay() + 6) % 7;
      const shift = (days: number) =>
        new Date(noon.getTime() + days * 86_400_000);
      const start = shift(-daysSinceMonday - 7);
      const end = shift(-daysSinceMonday - 1);
      const label = (date: Date, options: Intl.DateTimeFormatOptions) =>
        date.toLocaleDateString("en-US", { timeZone: "UTC", ...options });
      const long = {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      } as const;
      return {
        start: start.toISOString().slice(0, 10),
        end: end.toISOString().slice(0, 10),
        range: `${label(start, long)} to ${label(end, long)}`,
        startLabel: label(start, { month: "short", day: "numeric" }),
      };
    });

    // Step names end with the page's first sheet row, so each page is journaled on its own.
    const spendRows: unknown[][] = [];
    for (let firstRow = 2; ; firstRow += PAGE_SIZE) {
      const page = await ctx.step(`read-spend-rows-${firstRow}`, async () =>
        sdk.runAction({
          appKey: "google-sheets",
          actionType: "search",
          actionKey: "get_many_rows",
          connection: "google-sheets",
          inputs: {
            spreadsheet: SPREADSHEET_ID,
            worksheet: SPEND_WORKSHEET_ID,
            range: "A:Z",
            first_row: firstRow,
            row_count: PAGE_SIZE,
            output_format: "rows",
          },
        }),
      );
      const rows = RowsSchema.parse(page.data[0] ?? {}).rows;
      spendRows.push(...rows);
      if (rows.length < PAGE_SIZE) break;
    }

    const budgets = await ctx.step("read-campaign-budgets", async () =>
      sdk.runAction({
        appKey: "google-sheets",
        actionType: "search",
        actionKey: "get_many_rows",
        connection: "google-sheets",
        inputs: {
          spreadsheet: SPREADSHEET_ID,
          worksheet: BUDGET_WORKSHEET_ID,
          range: "A:Z",
          first_row: 2,
          row_count: PAGE_SIZE,
          output_format: "rows",
        },
      }),
    );

    const campaigns = new Map<string, Campaign>();
    let skippedRows = 0;
    for (const row of spendRows) {
      if (row.every((value) => String(value ?? "").trim() === "")) continue;
      const name = cell(row, SPEND_CAMPAIGN_COLUMN);
      const day = dayOf(cell(row, SPEND_DATE_COLUMN));
      const spend = amount(cell(row, SPEND_AMOUNT_COLUMN));
      if (!name || day === null || spend === null || Number.isNaN(spend)) {
        skippedRows += 1;
        continue;
      }
      if (day < week.start || day > week.end) continue;
      const key = campaignKey(name);
      const campaign = campaigns.get(key) ?? { name, spend: 0, budget: null };
      campaign.spend += spend;
      campaigns.set(key, campaign);
    }

    const unspentBudgets: Campaign[] = [];
    for (const row of RowsSchema.parse(budgets.data[0] ?? {}).rows) {
      const name = cell(row, BUDGET_CAMPAIGN_COLUMN);
      const budget = amount(cell(row, BUDGET_AMOUNT_COLUMN));
      if (!name || budget === null || Number.isNaN(budget)) continue;
      const campaign = campaigns.get(campaignKey(name));
      if (campaign) campaign.budget = budget;
      else unspentBudgets.push({ name, spend: 0, budget });
    }

    const ranked = [...campaigns.values()].sort((a, b) => b.spend - a.spend);
    const over = ranked.filter(
      (campaign) =>
        campaign.budget !== null && campaign.spend > campaign.budget,
    );
    const total = ranked.reduce((sum, campaign) => sum + campaign.spend, 0);
    const { range } = week;

    const overLine = (campaign: Campaign) => {
      const budget = campaign.budget ?? 0;
      const percent =
        budget > 0
          ? ` (${Math.round(((campaign.spend - budget) / budget) * 100)}%)`
          : "";
      return `- ${campaign.name}: ${money(campaign.spend)} of ${money(budget)}, ${money(campaign.spend - budget)}${percent} over`;
    };
    const summaryLine = (campaign: Campaign) =>
      campaign.budget === null
        ? `- ${campaign.name}: ${money(campaign.spend)}, no budget set`
        : `- ${campaign.name}: ${money(campaign.spend)} of ${money(campaign.budget)}`;

    const sections = [
      ranked.length === 0
        ? `No ad spend was logged for ${range}. Check that spend is still reaching the sheet.`
        : `Ad spend for ${range}: ${money(total)} across ${ranked.length} ${ranked.length === 1 ? "campaign" : "campaigns"}.`,
      over.length > 0
        ? [`Over budget (${over.length})`, ...over.map(overLine)].join("\n")
        : ranked.length > 0
          ? "No campaign went over its weekly budget."
          : "",
      ranked.length > 0
        ? ["By campaign, highest spend first", ...ranked.map(summaryLine)].join(
            "\n",
          )
        : "",
      unspentBudgets.length > 0
        ? [
            "Budgeted, no spend logged",
            ...unspentBudgets.map(
              (campaign) =>
                `- ${campaign.name} (${money(campaign.budget ?? 0)} budget)`,
            ),
          ].join("\n")
        : "",
      skippedRows > 0
        ? `${skippedRows} spend ${skippedRows === 1 ? "row was" : "rows were"} skipped because the date, campaign or amount couldn't be read.`
        : "",
    ];
    const body = sections.filter(Boolean).join("\n\n");
    const weekOf = `Ad spend for the week of ${week.startLabel}`;
    const subject =
      ranked.length === 0
        ? `${weekOf}: no spend logged`
        : over.length > 0
          ? `${weekOf}: ${over.length} ${over.length === 1 ? "campaign" : "campaigns"} over budget`
          : `${weekOf}: none over budget`;

    const sent = await ctx.step("send-spend-summary-email", async () =>
      sdk.runAction({
        appKey: "gmail",
        actionType: "write",
        actionKey: "message",
        connection: "gmail",
        inputs: {
          to: REPORT_EMAIL,
          subject,
          body,
          body_type: "plain",
        },
      }),
    );

    return {
      weekStart: week.start,
      weekEnd: week.end,
      campaigns: ranked.length,
      overBudget: over.map((campaign) => campaign.name),
      skippedRows,
      email: sent.data[0] ?? null,
    };
  },
);

export default workflow;
