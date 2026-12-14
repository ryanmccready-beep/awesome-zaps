import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  SPREADSHEET_ID,
  WORKSHEET_ID,
  READ_RANGE,
  NAME_COLUMN,
  EMAIL_COLUMN,
  PHONE_COLUMN,
  NOTE_COLUMN,
} from "./config.ts";

const sdk = createZapierSdk();

// Google Sheets returns at most 1,500 rows per read, so a longer sheet is read a page at a time.
const PAGE_SIZE = 1500;

// The note for each kind of gap. The zap knows these lines as its own, so it can swap one for another when a row's
// gap changes while keeping anything a person wrote in the note cell.
const NOTES = {
  email: "Follow up: ask for their email address.",
  phone: "Follow up: ask for their phone number.",
  both: "Follow up: no email or phone on file; find another way to reach them.",
};
const OWN_NOTES: string[] = Object.values(NOTES);

// The daily schedule trigger sends nothing the zap reads; the schema only checks that the input parses.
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

function followUpNote(email: string, phone: string): string | null {
  if (!email && !phone) return NOTES.both;
  if (!email) return NOTES.email;
  if (!phone) return NOTES.phone;
  return null;
}

function mergedNote(current: string, note: string): string {
  const kept = current
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !OWN_NOTES.includes(line));
  return [...kept, note].join("\n");
}

const workflow = defineDurable(
  "flag-leads-missing-email-or-phone-in-google-sheets",
  async (ctx, rawInput) => {
    InputSchema.parse(
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput,
    );

    const rows: Row[] = [];
    for (let firstRow = 2; ; firstRow += PAGE_SIZE) {
      const page = await ctx.step(
        `read-lead-rows-from-row-${firstRow}`,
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

    const updates: { row_number: string; [column: string]: string }[] = [];
    let flagged = 0;
    for (const row of rows) {
      const name = cell(row, NAME_COLUMN);
      const email = cell(row, EMAIL_COLUMN);
      const phone = cell(row, PHONE_COLUMN);
      // A row with no name, email or phone is a spacer, not a lead.
      if (!name && !email && !phone) continue;

      const note = followUpNote(email, phone);
      if (!note) continue;
      flagged += 1;

      const current = cell(row, NOTE_COLUMN);
      const next = mergedNote(current, note);
      if (next !== current) {
        updates.push({ row_number: String(row.id), [NOTE_COLUMN]: next });
      }
    }

    if (updates.length === 0) {
      return { leads: rows.length, flagged, notesWritten: 0 };
    }

    await ctx.step("add-follow-up-notes", async () =>
      sdk.runAction({
        appKey: "google-sheets",
        actionType: "write",
        actionKey: "update_row_lines",
        connection: "google-sheets",
        inputs: {
          spreadsheet: SPREADSHEET_ID,
          worksheet: WORKSHEET_ID,
          rows: updates,
        },
      }),
    );

    return {
      leads: rows.length,
      flagged,
      notesWritten: updates.length,
      rowsNoted: updates.map((update) => update.row_number),
    };
  },
);

export default workflow;
