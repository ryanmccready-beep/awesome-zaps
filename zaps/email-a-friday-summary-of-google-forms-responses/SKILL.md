---
name: email-a-friday-summary-of-google-forms-responses
description: Build a Zap on Zapier that runs every Friday afternoon, reads the Google Sheet a Google Form sends its responses to, and emails the user one Gmail summary of the responses from the past 7 days, each answer labelled with its question. Use when form responses already land in a tracker sheet and someone wants a weekly roundup instead of checking the sheet.
license: MIT
metadata:
  author: zapier
  summary: "Every Friday, you get one email listing the past week's Google Forms responses from your tracker sheet, each answer under its question."
  apps: "Google Forms, Google Sheets, Gmail, Schedule by Zapier"
  category: "Data & Analytics"
  job: "Reporting management"
  keywords: "weekly digest, survey, questionnaire"
---

# Email a Friday summary of Google Forms responses

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/email-a-friday-summary-of-google-forms-responses. Read the files there if this skill was installed on its own.

## What it does

Google Forms adds every new response to a row in the tracker sheet itself, once the form is linked to it (Responses tab, Link to Sheets). The Zap does the part Google Forms doesn't: the weekly summary.

1. **Trigger:** every Friday at 4:00 PM in the account's timezone (`schedule`, `everyWeek`).
2. **Google Sheets** reads the responses tab from row 1 down, 1,500 rows per read until the sheet runs out. Row 1 holds the question titles.
3. Each row's Timestamp (column A) is read in the spreadsheet's time zone and date order, and the rows from the 7 days before the run are kept.
4. **Gmail** sends one plain-text email to `SUMMARY_EMAIL`: the count, then each response with its timestamp and every answered question. It lists up to 50 responses and counts the rest, and ends with a link to the tracker.

When no responses came in that week, the email says so, so a quiet week still shows the Zap ran. A row whose Timestamp the Zap can't read is left out and counted in the email, which usually means `TIMESTAMP_DATE_ORDER` is wrong.

There's no AI step: the summary lists the answers as they are.

## Ask the user

Each `REPLACE_…` value is set per person. Resolve names to IDs with the user's own connections; don't ask them to paste an ID you can look up.

| Setting                | Where       | What goes there                                                                                                                                                                      |
| ---------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `SPREADSHEET_ID`       | `config.ts` | The sheet the form sends its responses to: look up its ID (the long ID in its URL) with the user's Google Sheets connection                                                          |
| `WORKSHEET_ID`         | `config.ts` | Look up from `SPREADSHEET_ID`: the worksheet ID of the tab the form writes to, named "Form Responses 1" unless renamed                                                               |
| `SUMMARY_EMAIL`        | `config.ts` | The address that gets the summary. Use the user's own Gmail address unless they name another                                                                                         |
| `TIMEZONE`             | `config.ts` | Look up from `SPREADSHEET_ID`: `properties.timeZone` from the Google Sheets `get_spreadsheet_by_id` action, such as `America/Chicago`                                                |
| `TIMESTAMP_DATE_ORDER` | `config.ts` | Look up from `SPREADSHEET_ID`: `"MDY"` when the Timestamp column shows the month first (the `en_US` locale), `"DMY"` when it shows the day first. Check a cell whose day is above 12 |

First ask whether the form already sends its responses to the tracker sheet. If not, the user links it in Google Forms: open the form, go to the Responses tab and choose Link to Sheets, then pick the tracker spreadsheet or create one. No Zapier action does this, so the user does it themselves. Ask what time on Friday they want the summary, and set `hod` in `triggers/every-week.ts`. Keep one day in `dow`, since each summary covers the 7 days before it.

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `google-sheets` to the user's Google Sheets connection for an account that can read the tracker, and `gmail` to the Gmail account that sends the summary. Schedule by Zapier and Google Forms need no connection.
2. **Source:** publish `workflow.ts`, `config.ts` and `lib/timestamps.ts`, with each `REPLACE_…` replaced by the user's answer. `triggers/every-week.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them. The trigger file names the app by its slug; for the trigger's `selected_api`, call `search_triggers` with that slug, find the row whose `key` is `everyWeek`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** inspect the Google Sheets `get_many_rows` action and the Gmail `message` action with the user's connections before the first test run, and fix any key in `workflow.ts` that doesn't match. Read the first rows of the responses tab with `get_many_rows` (`first_row: 1`, `output_format: "formatted_rows"`): row 1 should come back as `id: 1` with the question titles, and column A of the rows below it should hold the timestamps.

## Test it

The Zap only reads the tracker, so the real sheet is safe to test on; if it has no responses from the past week yet, the user can submit one or two test responses to the form first. Set `SUMMARY_EMAIL` to the user's own address for the test. The schedule trigger sends nothing the Zap reads, so run the draft test (`run_workflow_draft` in Zapier MCP) with an empty input:

```json
{}
```

Confirm the run's `responses` count matches the rows from the past 7 days, `unreadable` is 0, and the email arrived with each of those responses and its answers. The user deletes the test email and any test responses, not the agent.

## Notes

- The summary covers the 7 days before each run, so a weekly schedule covers every response once. Moving the schedule to another day or time leaves a gap or an overlap in the week of the change.
- The Zap never changes the tracker or the form.
- To keep responses in a sheet with columns of the user's own instead of the form's linked tab, add a second workflow on the Google Forms `new_form_response` trigger that adds each response as a row there, then point this Zap at that tab. One workflow has one trigger, so the two can't be combined.
- Answers go into the email as plain text. For a form that collects sensitive answers, send the summary only to an address the user controls.
- Never commit a real spreadsheet ID, email address or form response to a public copy of this folder.
