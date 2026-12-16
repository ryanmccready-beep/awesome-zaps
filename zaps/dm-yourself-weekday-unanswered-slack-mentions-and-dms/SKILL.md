---
name: dm-yourself-weekday-unanswered-slack-mentions-and-dms
description: Build a Zap on Zapier that on weekday mornings checks Google Calendar for out of office, then searches Slack for mentions and DMs you have not replied to lately and sends you a short linked list as a DM. Use when you skim Slack in the morning and want a waiting list of threads that still need you, without chasing every ping by hand.
license: MIT
metadata:
  author: zapier
  summary: "On weekday mornings, you get a Slack DM listing mentions and DMs you have not answered, and the run skips days when your calendar shows out of office."
  apps: "Slack, Google Calendar, Schedule by Zapier"
  category: "Personal Productivity"
  job: "Task management"
---

# Weekday Slack waiting list

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/dm-yourself-weekday-unanswered-slack-mentions-and-dms. Read the files there if this skill was installed on its own.

## What it does

1. **Trigger:** every weekday morning at 6:30 AM Pacific (`schedule`, `everyDay`, weekends off).
2. **Google Calendar** looks at out-of-office events on the primary calendar for today in `SCHEDULE_TIMEZONE`. When one covers today, the Zap stops and sends nothing.
3. **Slack** is searched through its API three times over the last `LOOKBACK_DAYS` (7), up to `SEARCH_PAGES` (15) pages of 100 each: messages that mention the user, DMs and group DMs to them, and their own messages. A mention or DM counts as answered when the user posted later in the same thread or later in the same DM. The rest are open loops. The user's ID comes from their connection (`auth.test`).
4. **Slack** sends a plain-text list (up to `MAX_ITEMS`, 25) as a DM from `BOT_NAME`, each line linked to the message. When there are no open loops, nothing is sent. When `LIST_TO_CHANNEL_ID` is set, the list posts to that channel instead of a DM.

## Ask the user

There is no `REPLACE_…` value. Ask when they skim Slack and set `hod`, `weekends`, and `timezone_override` in `triggers/every-day.ts` (6:30 AM Pacific, weekends `no`, by default). Set `SCHEDULE_TIMEZONE` in `config.ts` to the same timezone so the out-of-office check matches the trigger.

Also review defaults: `LOOKBACK_DAYS` (7), `SEARCH_PAGES` (15), `MAX_ITEMS` (25), `BOT_NAME`, and leave `LIST_TO_CHANNEL_ID` empty unless they want the list in a channel.

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `slack` to the user's own Slack connection (the searches run as them) and `google-calendar` to their Google account.
2. **Source:** publish `workflow.ts`, `config.ts`, and `lib/slack-open-loops.ts`. `triggers/every-day.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them. The trigger file names the app by its slug; for the trigger's `selected_api`, call `search_triggers` with `schedule`, find the row whose `key` is `everyDay`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** inspect the Slack `direct_message` and `channel_message` actions with the user's connection before the first test run. Slack and Google Calendar are read through their APIs where no action exists.

## Test it

Run a draft test (`run_workflow_draft` in Zapier MCP). The list only goes to the user (or a channel they set), so the test is safe on their real week. The schedule trigger sends nothing the Zap reads, so any input works:

```json
{}
```

Confirm the message lists real mentions or DMs they have not answered, with working links, or that it skips when the calendar shows out of office. The user deletes the test message, not the agent.

## Notes

- Only the user sees the list when it is a DM, so it reads DMs and private channels they are in. Nothing is posted anywhere else unless they set `LIST_TO_CHANNEL_ID`.
- A reply in a different place does not count as an answer: if someone asks in a channel thread and they answer in a DM, the ask still shows.
- Slack allows each app about 20 searches a minute per workspace, and every Zap on Zapier's Slack app in that workspace shares it. Each page is its own step with a short pause and a retry on rate limits; a busy week can take several minutes to read.
- Slack search does not index bot messages, so alerts from other Zaps never show as open loops.
- The list is deterministic text, not AI: it does not filter jokes or FYIs. Trim `LOOKBACK_DAYS` or edit the formatter in `workflow.ts` if they want a shorter list.
