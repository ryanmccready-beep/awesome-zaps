---
name: nudge-stalled-slack-review-requests-with-ai
description: Build a Zap on Zapier that runs each weekday morning, finds the user's recent Slack messages asking someone to review a draft, doc or design, reads each thread, and has AI by Zapier decide whether the review has stalled. When it has, the Zap posts a short, friendly nudge in the thread as the user. Use when someone sends work for review in Slack and keeps chasing threads that went quiet.
license: MIT
metadata:
  author: zapier
  summary: "Each weekday morning, the Zap finds your Slack review requests that went quiet or blew past their deadline and posts a friendly nudge in the thread as you."
  apps: "Slack, AI by Zapier, Schedule by Zapier"
  category: "Personal Productivity"
  job: "Team communication"
  keywords: "follow-up, reminder, feedback, approval, chase"
---

# Nudge stalled Slack review requests with AI

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/nudge-stalled-slack-review-requests-with-ai. Read the files there if this skill was installed on its own.

## What it does

1. **Trigger:** each weekday at 9:30 AM Eastern (`schedule`, `everyDay`).
2. **Slack** searches the user's own messages from the last `LOOKBACK_DAYS` (7) through its API, up to `SEARCH_PAGES` (5) pages of 100. `SEARCH_IN` can narrow the search to one channel. The user's ID comes from their connection (`auth.test`), so there's nothing to look up.
3. **Workflow** keeps the first message of each thread that uses one of `REVIEW_WORDS` ("review", "feedback", "look" and so on). It skips thread replies and DMs.
4. **Slack** gives each thread's replies (`conversations.replies`). A thread with activity in the last `QUIET_HOURS` (24) is left alone. So is one where the user posted last, which covers a nudge from the day before.
5. **AI by Zapier** (`ai`) reads the request, the replies and their dates. It decides whether the message asks for a review, and whether the review is done, not due yet, waiting on the user, or stalled. Since a reply might approve the work, put it off or ask a new question, the AI reads the whole thread, and only a stalled review gets a nudge. For a stalled one it writes one or two friendly sentences that name any deadline or ETA from the thread.
6. **Slack** posts the nudge in the thread as the user (`channel_message` with `as_bot: "no"`). It tags anyone the request tagged who hasn't replied yet, since they don't follow the thread.

The run returns each thread it checked and what happened to it. The Zap never edits or deletes messages.

## Ask the user

There's no `REPLACE_…` value. Ask when their team starts its day, and set `hod` and `timezone_override` in `triggers/every-weekday-morning.ts` (9:30 AM `America/New_York` by default, weekdays only).

Then show them the defaults in `config.ts` and change any they want:

- `SEARCH_IN`: empty watches every channel they post in. To watch one channel, set it to a Slack search modifier like `in:#design-reviews`.
- `QUIET_HOURS`: how long a thread sits quiet before it's nudged (24).
- `REVIEW_WORDS`: add the words their team uses to ask for a review, like "sanity check". A request with none of them is never checked.

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `slack` to the user's own Slack connection, since the search runs as them and the nudges post as them. `ai` runs on AI by Zapier's managed credentials and needs no connection of its own.
2. **Source:** publish `workflow.ts` and `config.ts`. `triggers/every-weekday-morning.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them. The trigger file names the app by its slug; for the trigger's `selected_api`, call `search_triggers` with that slug, find the row whose `key` is the trigger's `event`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** inspect the Slack `channel_message` action and the AI by Zapier `get_completion` action with the user's connections before the first test run, and fix any key in `workflow.ts` that doesn't match. Slack's search and thread replies are read through its API, so there's nothing else to inspect.

## Test it

Test in a channel the user owns, so no one else gets a nudge. In the test draft, set `SEARCH_IN` to that channel plus a word only the test uses, like `in:#my-test-channel nudgetest`, and `QUIET_HOURS` to `0`. As the user, post a top-level message in the channel with no tags, such as "[install-test] nudgetest Could you review the launch checklist draft by end of day yesterday? Feedback welcome." Wait a minute for Slack's search to index it.

Run a draft test (`run_workflow_draft` in Zapier MCP). The schedule trigger sends nothing the Zap reads, so any input works:

```json
{}
```

Confirm the run's `outcomes` entry for the test message starts with `nudged`, and the nudge appears in its thread as the user and mentions the missed deadline. Run it again and confirm the same message now reads `already-followed-up`, with no second nudge. Then put `SEARCH_IN` and `QUIET_HOURS` back. The user deletes the test messages, not the agent.

## Notes

- Nudges post as the user, so they read like the user's own follow-up. A thread gets one nudge, and another only after someone replies and it stalls again.
- Each likely request in the window makes one AI by Zapier call per run, including ones already approved, until it's older than `LOOKBACK_DAYS`.
- The request's text and its replies go to AI by Zapier, including from private channels the user is in.
- Slack search doesn't index bot messages, so requests posted by a bot or another Zap aren't found. Requests posted inside someone else's thread aren't either.
- DMs are skipped: Slack won't let Zapier's connection read DM threads.
- Slack allows each app about 20 searches a minute per workspace, shared by every Zap on Zapier's Slack app there. Each search page is its own step, so a rate-limited page waits a minute and tries again.
