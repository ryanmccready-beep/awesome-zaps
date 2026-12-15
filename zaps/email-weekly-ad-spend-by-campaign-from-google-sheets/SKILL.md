---
name: email-weekly-ad-spend-by-campaign-from-google-sheets
description: Build a Zap on Zapier that runs every Monday, reads the user's daily ad spend from a Google Sheet, totals last week's spend by campaign, compares each total with that campaign's weekly budget from a second tab, and sends one Gmail email that lists any campaign over budget first. Use when someone logs ad spend in a sheet (from Google Ads, Meta, LinkedIn or any other platform) and wants to know each week where spend went and what went over budget, without building the report by hand.
license: MIT
metadata:
  author: zapier
  summary: "Every Monday, one email tells you which campaigns went over their weekly budget last week, followed by each campaign's spend from your Google Sheet."
  apps: "Google Sheets, Gmail, Schedule by Zapier"
  category: "Marketing"
  job: "Marketing analytics"
  keywords: "ppc, paid media, meta ads, overspend, pacing"
---

# Weekly ad spend by campaign, with an over-budget email

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/email-weekly-ad-spend-by-campaign-from-google-sheets. Read the files there if this skill was installed on its own.

## What it does

1. **Trigger:** every Monday at 8:00 AM in `TIMEZONE` (`schedule`, `everyWeek`).
2. **Google Sheets** reads the spend tab, 1,500 rows per step until it reaches the end. Each row is one campaign's spend on one day. The Zap keeps the rows dated last Monday through Sunday and totals them by campaign.
3. **Google Sheets** reads the budget tab: one row per campaign with its weekly budget. Campaign names are matched without regard to case or extra spaces.
4. **Gmail** sends one plain-text email to `REPORT_EMAIL`:
   - The week's total spend.
   - Each campaign over budget, by how much and by what percent.
   - Each campaign with spend last week against its budget, highest spend first.
   - Budgeted campaigns with no spend logged.
   - If any spend rows couldn't be read, how many.

The subject says how many campaigns went over budget, for example "Ad spend for the week of Dec 7: 1 campaign over budget". The email still goes out when nothing is over budget or no spend was logged, so a broken spend feed shows up. The Zap only reads the sheet and never changes it.

## Ask the user

Each `REPLACE_…` value is set per person. Resolve names to IDs with the user's own Google Sheets connection; don't ask them to paste an ID you can look up.

| Setting                       | Where                                                                     | What goes there                                                                                                                                |
| ----------------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `REPLACE_SPREADSHEET_ID`      | `config.ts`, `SPREADSHEET_ID`                                             | The sheet with their daily ad spend and weekly budgets: ask which one, then look up its ID                                                     |
| `REPLACE_SPEND_WORKSHEET_ID`  | `config.ts`, `SPEND_WORKSHEET_ID`                                         | The tab with one row per campaign per day, from that sheet's worksheet list (`"0"` is the first tab)                                           |
| `REPLACE_BUDGET_WORKSHEET_ID` | `config.ts`, `BUDGET_WORKSHEET_ID`                                        | The tab with one row per campaign and its weekly budget                                                                                        |
| `REPLACE_REPORT_EMAIL`        | `config.ts`, `REPORT_EMAIL`                                               | The address that gets the summary, the user's own unless they say otherwise                                                                    |
| `REPLACE_TIMEZONE`            | `config.ts`, `TIMEZONE` and `triggers/every-week.ts`, `timezone_override` | The time zone their spend dates are in, as a name from the Schedule trigger's list, like `America/New_York`. The same value goes in both files |

Then read row 1 of each tab with them and set the column letters in `config.ts`. By default the spend tab is Date in A, Campaign in B and Spend in C, and the budget tab is Campaign in A and Weekly Budget in B. Other columns, like a platform, are ignored. Set `CURRENCY` if they don't work in US dollars. Ask what day and time they review spend, and set `dow` and `hod` in `triggers/every-week.ts`.

If they have no budget tab, offer to add one: a tab with a header row, then each campaign name exactly as it appears on the spend tab and its weekly budget.

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `google-sheets` to the user's Google Sheets connection for an account that can read the sheet, and `gmail` to their Gmail connection for the account the summary is sent from.
2. **Source:** publish `workflow.ts` and `config.ts`, with each `REPLACE_…` replaced by the user's answer. `triggers/every-week.ts` and `connections/` aren't published as code; set the workflow's trigger and connection bindings from them. The trigger file names the app by its slug; for the trigger's `selected_api`, call `search_triggers` with that slug, find the row whose `key` is the trigger's `event`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** inspect the Google Sheets `get_many_rows` action and the Gmail `message` action with the user's connections before the first test run, and fix any key in `workflow.ts` that doesn't match. Run `get_many_rows` on the spend tab with `output_format` set to `rows` and check that the dates read as `2026-12-07` or `12/7/2026`. The Zap skips rows with any other date format and counts them in the email. If yours differ, set the date column's format to one of those in Google Sheets.

## Test it

Run a draft test (`run_workflow_draft` in Zapier MCP) with `REPORT_EMAIL` set to the user's own address. The Zap only reads the sheet, so their real spend log is safe to test on. The schedule trigger sends nothing the Zap reads, so any input works:

```json
{}
```

The run covers the last full Monday-to-Sunday week before today. To check the math on a sheet with no real data yet, add example rows dated last week, like `[install-test] Holiday Sale - Search` at `$90.00` a day against a `500` weekly budget. Confirm one email arrives with the right total, that the campaigns over budget are listed first, and that the subject's count matches. Leave the test email and any example rows for the user to delete.

## Notes

- To send the email only when a campaign is over budget, return before the Gmail step when the over-budget list is empty.
- To post the summary to a Slack channel as well, add a Slack step after the email with the same text.
- Spend amounts can carry currency symbols and thousands separators ("$1,234.50"). Amounts written with a comma as the decimal mark ("1.234,50") read wrong; format the column as a plain number.
- A campaign on the spend tab with no budget row is listed as "no budget set" and never counts as over budget.
- The budget tab is read in one step of up to 1,500 campaigns.
- Rows on the spend tab that are blank are ignored. Rows with an unreadable date, campaign or amount, like a totals row, are counted in the email as skipped.
