---
name: flag-leads-missing-email-or-phone-in-google-sheets
description: Build a Zap on Zapier that reads every row of a Google Sheets leads sheet each weekday morning, finds leads with no email address or no phone number, and writes a follow-up note next to each one saying what to ask for. Use when someone keeps leads in a spreadsheet and wants the incomplete ones flagged before they start their follow-ups.
license: MIT
metadata:
  author: zapier
  summary: "Every weekday morning, each lead in your Google Sheet with no email or no phone number gets a follow-up note beside it saying what to ask for."
  apps: "Google Sheets, Schedule by Zapier"
  category: "Sales"
  job: "Lead management"
  keywords: "data hygiene, crm cleanup, incomplete contacts"
---

# Flag leads missing an email or phone in Google Sheets

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/flag-leads-missing-email-or-phone-in-google-sheets. Read the files there if this skill was installed on its own.

## What it does

1. **Trigger:** every weekday at 8:00 AM in the account's timezone (`schedule`, `everyDay`).
2. **Google Sheets** reads every row of the leads tab from row 2 down, 1,500 rows per read until the sheet runs out.
3. Each row with no email or no phone number gets a note: ask for their email address, ask for their phone number, or, when both are blank, find another way to reach them. Rows with no name, email or phone are skipped as spacers.
4. **Google Sheets** writes the notes to `NOTE_COLUMN` in one update. Only that column changes.

The note column can hold the user's own notes too. The Zap keeps any text a person wrote there and adds its line below it. When a row's gap changes, such as a phone number added to a row that had neither, the Zap swaps its old line for the new one. A row already carrying the right note is left alone, so the Zap writes nothing on a day nothing changed.

There's no AI step: a blank cell is a fixed rule, so the same sheet always gets the same notes.

## Ask the user

Each `REPLACE_…` value is set per person. Resolve names to IDs with the user's own connections; don't ask them to paste an ID you can look up.

| Setting          | Where       | What goes there                                                                                                         |
| ---------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------- |
| `SPREADSHEET_ID` | `config.ts` | The Google Sheet that holds the leads: look up its ID (the long ID in its URL) with the user's Google Sheets connection |
| `WORKSHEET_ID`   | `config.ts` | The tab with the leads: look up its worksheet ID with the user's Google Sheets connection. The first tab is usually `0` |

Then open the leads tab with them and set the column keys in `config.ts` to their headers (`COL$A` is column A): `NAME_COLUMN`, `EMAIL_COLUMN`, `PHONE_COLUMN` and `NOTE_COLUMN`. If the sheet has no column for notes, ask the user to add an empty one, such as "Follow-up note", next to the lead data. `READ_RANGE` (`A:Z`) must reach the note column. Ask when they work their leads, and set `hod` and `weekends` in `triggers/every-day.ts`.

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `google-sheets` to the user's Google Sheets connection for the account that owns the leads sheet. Schedule by Zapier needs no connection.
2. **Source:** publish `workflow.ts` and `config.ts`, with each `REPLACE_…` replaced by the user's answer. `triggers/every-day.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them. The trigger file names the app by its slug; for the trigger's `selected_api`, call `search_triggers` with that slug, find the row whose `key` is `everyDay`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** inspect the Google Sheets `get_many_rows` and `update_row_lines` actions with the user's connection and the leads tab before the first test run, and fix any key in `workflow.ts` that doesn't match. `get_many_rows` with `output_format: "formatted_rows"` should return each row with its row number as `id` and a `COL$` key for each filled cell.

## Test it

The Zap writes to the sheet it reads, so test on a copy: ask the user to duplicate the leads sheet (or make a small one with the same headers) and point `SPREADSHEET_ID` at the copy for the test. Give it rows like these, with no real people in them:

| Name         | Email            | Phone    | Company     | Follow-up note             |
| ------------ | ---------------- | -------- | ----------- | -------------------------- |
| Ada Example  | ada@example.com  | 555-0101 | Example Co  |                            |
| Ben Example  |                  | 555-0102 | Example Co  |                            |
| Cara Example | cara@example.com |          | Example Org |                            |
| Dev Example  |                  |          | Example Net |                            |
| Eve Example  |                  | 555-0105 |             | Met at the expo; call them |

These match the default column keys in `config.ts`; if the user's copy is laid out differently, set the keys to match it.

The schedule trigger sends nothing the Zap reads, so run the draft test (`run_workflow_draft` in Zapier MCP) with an empty input:

```json
{}
```

Confirm the run reports 4 flagged and 4 notes written, and read the copy back: Ada's note stays empty, Ben's asks for an email address, Cara's for a phone number, Dev's says to find another way to reach them, and Eve's keeps "Met at the expo; call them" with the email line below it. Run it again and confirm it writes nothing. Then point `SPREADSHEET_ID` back at the real sheet before publishing. The user deletes the test copy, not the agent.

## Notes

- The Zap never clears a note. When a flagged lead's email and phone are both filled in, its follow-up line stays until someone deletes it.
- "Missing" means a blank cell. An email address without an `@` or a phone number that's too short counts as filled in.
- Only the note column is written. Sorting or inserting rows between runs is safe, since each run reads the row numbers fresh.
- To flag other gaps, such as a missing company, add a check and a note for it in `workflow.ts`, and add the note's text to `NOTES` so the Zap knows it as its own.
- Never commit a real spreadsheet ID or a real lead to a public copy of this folder.
