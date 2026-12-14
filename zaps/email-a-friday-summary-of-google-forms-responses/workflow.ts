import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  SPREADSHEET_ID,
  WORKSHEET_ID,
  SUMMARY_EMAIL,
  TIMEZONE,
  TIMESTAMP_DATE_ORDER,
  TIMESTAMP_COLUMN,
  READ_RANGE,
  SUBJECT,
} from "./config.ts";
import { parseTimestamp } from "./lib/timestamps.ts";

const sdk = createZapierSdk();

// Google Sheets returns at most 1,500 rows per read, so a longer tracker is read a page at a time.
const PAGE_SIZE = 1500;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
// Responses the email lists in full; any beyond this are counted, and the tracker link has the rest.
const MAX_LISTED = 50;

// The weekly schedule trigger sends nothing the zap reads; the schema only checks that the input parses.
const InputSchema = z.object({}).loose();

// One row of get_many_rows' formatted output: its sheet row number as `id`, and a COL$ key for each filled cell.
const RowSchema = z.object({ id: z.number() }).catchall(z.unknown());
const PageSchema = z
  .object({ formatted_rows: z.array(RowSchema).default([]) })
  .loose();

type Row = z.infer<typeof RowSchema>;

function cell(row: Row, column: string): string {
  return String(row[column] ?? "").trim();
}

function responseLines(header: Row, row: Row, position: number): string[] {
  const answers = Object.keys(header)
    .filter((column) => column.startsWith("COL$"))
    .filter((column) => column !== TIMESTAMP_COLUMN && cell(row, column))
    .map((column) => `   ${cell(header, column)}: ${cell(row, column)}`);
  return [`${position}. ${cell(row, TIMESTAMP_COLUMN)}`, ...answers, ""];
}

const workflow = defineDurable(
  "email-a-friday-summary-of-google-forms-responses",
  async (ctx, rawInput) => {
    InputSchema.parse(
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput,
    );

    const summaryAt = await ctx.step("capture-summary-time", async () =>
      Date.now(),
    );

    // Row 1 is read too: its headers are the question titles each answer is labelled with.
    const rows: Row[] = [];
    for (let firstRow = 1; ; firstRow += PAGE_SIZE) {
      const page = await ctx.step(
        `read-tracker-rows-from-row-${firstRow}`,
        async () =>
          sdk.runAction({
            appKey: "google-sheets",
            actionType: "search",
            actionKey: "get_many_rows",
            connection: "google-sheets",
            inputs: {
              spreadsheet: SPREADSHEET_ID,
              worksheet: WORKSHEET_ID,
              range: READ_RANGE,
              first_row: firstRow,
              row_count: PAGE_SIZE,
              output_format: "formatted_rows",
            },
          }),
      );
      const pageRows = PageSchema.parse(page.data[0] ?? {}).formatted_rows;
      rows.push(...pageRows);
      if (pageRows.length < PAGE_SIZE) break;
    }

    const header = rows.find((row) => row.id === 1) ?? { id: 1 };
    const responses: Row[] = [];
    let unreadable = 0;
    for (const row of rows) {
      const stamp = cell(row, TIMESTAMP_COLUMN);
      if (row.id === 1 || !stamp) continue;
      const at = parseTimestamp(stamp, TIMESTAMP_DATE_ORDER, TIMEZONE);
      if (at === null) unreadable += 1;
      else if (at > summaryAt - WEEK_MS && at <= summaryAt) responses.push(row);
    }

    const count = responses.length;
    const listed = responses.slice(0, MAX_LISTED);
    const body = [
      count === 0
        ? "No new form responses in the last 7 days."
        : `${count} new form response${count === 1 ? "" : "s"} in the last 7 days:`,
      "",
      ...listed.flatMap((row, index) => responseLines(header, row, index + 1)),
      ...(count > listed.length
        ? [`…and ${count - listed.length} more in the tracker.`, ""]
        : []),
      ...(unreadable > 0
        ? [
            `${unreadable} row${unreadable === 1 ? " has a timestamp" : "s have timestamps"} the summary couldn't read, so ${unreadable === 1 ? "it was" : "they were"} left out.`,
            "",
          ]
        : []),
      `Tracker: https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}`,
    ].join("\n");

    const sent = await ctx.step("email-weekly-summary", async () =>
      sdk.runAction({
        appKey: "gmail",
        actionType: "write",
        actionKey: "message",
        connection: "gmail",
        inputs: {
          to: [SUMMARY_EMAIL],
          subject: `${SUBJECT}: ${count} new response${count === 1 ? "" : "s"}`,
          body,
          body_type: "plain",
        },
      }),
    );

    return {
      responses: count,
      listed: listed.length,
      unreadable,
      email: sent.data[0] ?? null,
    };
  },
);

export default workflow;
