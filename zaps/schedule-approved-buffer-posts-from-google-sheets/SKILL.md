---
name: schedule-approved-buffer-posts-from-google-sheets
description: Build a Zap on Zapier that schedules each approved row in a Google Sheets content calendar as a Buffer post at that row's publish time. Use when a marketing team plans social posts in a sheet and wants approved rows to land in Buffer without retyping publish times or post copy.
license: MIT
metadata:
  author: zapier
  summary: "When a content calendar row's status shows approved, the Zap schedules that row's copy in Buffer for the row's publish time and channel."
  apps: "Google Sheets, Buffer"
  category: "Marketing"
  job: "Social media marketing"
  keywords: "editorial, queue, publishing"
---

# Schedule approved Buffer posts from a Google Sheets calendar

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/schedule-approved-buffer-posts-from-google-sheets. Read the files there if this skill was installed on its own.

## What it does

1. **Trigger:** a row is added or updated in the content calendar worksheet (`google-sheets`, `updated_row_notify_hook`, "New or Updated Spreadsheet Row"). `dedupe_column` is set to the approval status column so only status edits re-fire on existing rows; new rows always fire.
2. **Code** checks the row's status, post text, publish time and channel label. Rows that are not approved, have no text, have an unreadable or past publish time, or use a channel label that is not in `CHANNEL_IDS` stop with `skipped: true`.
3. **Buffer** runs "Add to Queue" with method Schedule Post, using the row's text, optional media URL and tags, and the `channelId` mapped from the row's channel label.

The Zap does not edit the spreadsheet.

## Ask the user

Each `REPLACE_…` value is set per person. Resolve names to IDs with the user's own connections; don't ask them to paste an ID you can look up.

| Setting                          | Where                                                                                               | What goes there                                                       |
| -------------------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `REPLACE_SPREADSHEET_ID`         | `triggers/updated-row-notify-hook.ts`, `spreadsheet`                                                | The content calendar spreadsheet                                      |
| `REPLACE_WORKSHEET_ID`           | `triggers/updated-row-notify-hook.ts`, `worksheet`                                                  | The tab that holds the calendar rows                                  |
| `REPLACE_STATUS_HEADER`          | `config.ts`, `STATUS_HEADER`; same string in `triggers/updated-row-notify-hook.ts`, `dedupe_column` | The column header that holds approval status                          |
| `REPLACE_POST_TEXT_HEADER`       | `config.ts`, `POST_TEXT_HEADER`                                                                     | The column header with the post copy                                  |
| `REPLACE_SCHEDULED_AT_HEADER`    | `config.ts`, `SCHEDULED_AT_HEADER`                                                                  | The column header with the publish date and time                      |
| `REPLACE_CHANNEL_HEADER`         | `config.ts`, `CHANNEL_HEADER`                                                                       | The column header that names which Buffer channel the row targets     |
| `REPLACE_BUFFER_ORGANIZATION_ID` | `config.ts`, `BUFFER_ORGANIZATION_ID`                                                               | Their Buffer organization                                             |
| `REPLACE_CHANNEL_LABEL`          | `workflow.ts`, `CHANNEL_IDS` key                                                                    | One label that appears in the channel column (for example `LinkedIn`) |
| `REPLACE_BUFFER_CHANNEL_ID`      | `workflow.ts`, `CHANNEL_IDS` value                                                                  | The Buffer `channelId` for that label                                 |

Optional columns: set `REPLACE_ATTACHMENT_HEADER` and `REPLACE_TAGS_HEADER` in `config.ts` only when the sheet has those columns; leave the `REPLACE_` placeholders when unused.

Also review with the user: `APPROVED_VALUE` in `config.ts` (default `Approved`), each `CHANNEL_IDS` entry for every channel label they use, and `SCHEDULING_TYPE` in `workflow.ts` after sampling Buffer's "Add to Queue" action with `method` set to Schedule Post.

Before the first test, read the sheet's header row with their Google Sheets connection and set every header constant in `config.ts` to match exactly.

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `google-sheets` to the account that owns the calendar and `buffer` to the account that publishes. The trigger uses `google-sheets`; Buffer runs on `buffer`.
2. **Source:** publish `workflow.ts` and `config.ts`, with each `REPLACE_…` replaced by the user's answer. `triggers/updated-row-notify-hook.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them. The trigger file names the app by its slug; for the trigger's `selected_api`, call `search_triggers` with that slug, find the row whose `key` is `updated_row_notify_hook`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** sample the Google Sheets trigger on the calendar sheet, then inspect Buffer's `update` ("Add to Queue") action with `method` Schedule Post before the first test. Match every key in `workflow.ts` to what those calls return.

## Test it

Use a private draft test sheet the user creates for this test. Run draft test runs with the sample rows below after `CHANNEL_IDS`, headers and IDs are filled in.

Approved row (should schedule one post in Buffer for the given time):

```json
{
  "id": 2,
  "row": 2,
  "Status": "Approved",
  "Post": "Example post copy for an install test.",
  "Publish time": "2030-06-15T14:00:00",
  "Channel": "Example Channel",
  "_content_hash": "example-approved-row"
}
```

Replace the example header keys (`Status`, `Post`, `Publish time`, `Channel`) with the user's real headers once `config.ts` is set. `Channel` must match a key in `CHANNEL_IDS`.

Draft status (should send nothing; run output reads `skipped: true, reason: status-not-approved`):

```json
{
  "id": 3,
  "row": 3,
  "Status": "Draft",
  "Post": "Should not publish.",
  "Publish time": "2030-06-16T14:00:00",
  "Channel": "Example Channel",
  "_content_hash": "example-draft-row"
}
```

Confirm the first run creates a scheduled Buffer post with the sample text and time, and that the second run stops at the status check. If run-status tools aren't available, check the post in Buffer directly. Then publish, confirm the trigger is active, and tell the user to delete the test rows and any test posts. The user deletes test data, not the agent.

## Notes

- **Make it yours:** add `ATTACHMENT_HEADER` when rows include image URLs, map more `CHANNEL_IDS` entries for each network, or change `APPROVED_VALUE` to match the team's wording.
- **Too long for a channel:** this template does not check character limits. A follow-up Zap can flag rows whose post text exceeds each channel's limit.
