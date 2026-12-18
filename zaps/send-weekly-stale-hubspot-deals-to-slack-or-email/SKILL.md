---
name: send-weekly-stale-hubspot-deals-to-slack-or-email
description: Build a Zap on Zapier that every week finds open HubSpot deals with no activity in 14 days and sends one list grouped by deal owner to Slack or email. Use when sales leaders want a recurring stale-pipeline digest without manual HubSpot views or per-deal tasks.
license: MIT
metadata:
  author: zapier
  summary: "Every week, open HubSpot deals with no activity in 14 days roll up into one owner-grouped list in Slack or email, so reps see what needs a follow-up."
  apps: "Schedule by Zapier, HubSpot, Slack, Gmail"
  category: "Sales & CRM"
  job: "Pipeline management"
  keywords: "inactivity, digest, dormant"
---

# Send weekly stale HubSpot deals to Slack or email

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/send-weekly-stale-hubspot-deals-to-slack-or-email. Read the files there if this skill was installed on its own.

## What it does

1. **Trigger:** every week on the day and time set in `triggers/every-week.ts` (`schedule`, `everyWeek`).
2. **HubSpot's search API**, called through the user's HubSpot connection, lists open deals (`hs_is_closed` is `false`) whose activity property is older than 14 days or empty, oldest first, with deal name, stage, owner and amount. HubSpot's Find Deal action returns a single deal, so the template doesn't use it.
3. The workflow keeps deals whose last activity is older than 14 days (or have no activity date), drops closed-won and closed-lost stages, and caps the list at 100 deals per run for rate limits.
4. For each deal owner on the list, **HubSpot** looks up the owner's name.
5. The workflow builds one message with deals grouped under each owner (and an Unassigned section when needed).
6. When `NOTIFICATION_TARGET` is `slack`, **Slack** posts the message to your channel. When it is `email`, **Gmail** sends the same list as plain text.

## Ask the user

Each `REPLACE_…` value is set per person. Resolve names to IDs with the user's own connections; don't ask them to paste an ID you can look up.

| Setting               | What goes there                                                                                                  |
| --------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `HUBSPOT_PORTAL_ID`   | Their HubSpot account ID (the number in `app.hubspot.com` URLs)                                                  |
| `NOTIFICATION_TARGET` | `slack` or `email`                                                                                               |
| `SLACK_CHANNEL`       | The Slack channel for the list, when target is `slack`                                                           |
| `EMAIL_TO`            | The address that receives the list, when target is `email`                                                       |
| `ACTIVITY_PROPERTY`   | The HubSpot deal property for last activity (often `notes_last_contacted` or `hs_last_sales_activity_timestamp`) |

Also review the defaults with them: `STALE_DAYS` and `MAX_DEALS_PER_RUN` in `workflow.ts`, and the Monday 9:00 AM schedule in `triggers/every-week.ts`.

Before installing, confirm:

- Which HubSpot connection to use, and whether a sandbox or test portal is available for the first run.
- That `hs_is_closed` filters open deals in their portal. If not, agree on a different search filter before the first test run.
- That their activity property is a date property the search API can filter with `LT` and `NOT_HAS_PROPERTY`: look it up in their HubSpot deal properties.

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `hubspot` to the HubSpot connection for the portal to scan. Bind `slack` when `NOTIFICATION_TARGET` is `slack`, or `gmail` when it is `email` (you can bind both during setup). Schedule by Zapier needs no connection.
2. **Source:** publish `workflow.ts`, `lib/stale-deals.ts`, and `config.ts`, with each `REPLACE_…` replaced by the user's answer. `triggers/every-week.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them. The trigger file names apps by slug; for the trigger's `selected_api`, call `search_triggers` with that slug, find the row whose `key` is the trigger's `event`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** inspect HubSpot Get Owner by ID (`get_owner_by_id`), Slack Send Channel Message (`channel_message`), and Gmail Send Email (`message`) with the user's connections before the first test run, and fix any key in `workflow.ts` that doesn't match.

## Test it

Run once as a draft on a **test** HubSpot portal (not production customer data). Set `NOTIFICATION_TARGET` to `slack` and `SLACK_CHANNEL` to a test channel you own, or set it to `email` and `EMAIL_TO` to your own address.

The schedule trigger has no sample payload. Start a **manual test run** from the Zap draft (Run once), or temporarily switch the trigger to a manual trigger for the test.

Check that:

- The Slack message or email lists only open deals whose activity property is older than 14 days (or empty).
- Deals are grouped by owner name, with links that open in the user's HubSpot portal when using Slack.
- When every open deal is active, the message says no deals crossed the threshold.

If run-status tools aren't available, read the message in Slack or Gmail directly. The user deletes test messages; the agent doesn't.

## Notes

- This is a **list**, not per-deal tasks. To create a HubSpot task for each stale deal, add a loop after the report step.
- The search pages 100 deals at a time and stops at `MAX_DEALS_PER_RUN` (100), oldest activity first, so the list shows the deals that have gone quiet longest. When more match, the report says it was capped. Raise the cap for big portals; each extra page is one more search call against HubSpot's rate limit.
- Keep real portal IDs, channel IDs and email addresses out of any copy you commit.
