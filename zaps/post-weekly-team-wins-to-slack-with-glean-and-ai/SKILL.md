---
name: post-weekly-team-wins-to-slack-with-glean-and-ai
description: Build a Zap on Zapier that searches Glean every Friday for your teammates' wins from the past week, has AI draft an excited kudos recap with links, and posts it in your team's Slack channel. Use when a lead wants a weekly celebration post without manually combing Slack, Drive and docs.
license: MIT
metadata:
  author: zapier
  summary: "Every Friday, AI searches Glean for your team's wins, writes a kudos recap with links, and posts it in Slack."
  apps: "Glean, Slack, AI by Zapier, Schedule by Zapier"
  category: "Personal Productivity"
  job: "Team communication"
---

# Post weekly team wins to Slack with Glean and AI

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/post-weekly-team-wins-to-slack-with-glean-and-ai. Read the files there if this skill was installed on its own.

## What it does

1. **Trigger:** every Friday at 9:00 AM Eastern (`schedule`, `everyWeek`). The week counts from Monday at midnight UTC.
2. **Glean** searches company knowledge for each name in `TEAM_MEMBER_NAMES` plus `WIN_KEYWORDS`, up to `GLEAN_PAGE_SIZE` (25) hits. Hits without a parseable date stay in; others are kept only when their `created` date falls this week.
3. **AI by Zapier** writes the recap in `RECAP_INSTRUCTIONS`: an excited opener, up to ten bullets crediting teammates with links when URLs are in the data, under 2,400 characters.
4. **Slack** posts the recap in `SLACK_CHANNEL` with link previews off. A member ID in `SLACK_CHANNEL` sends it as a DM.

## Ask the user

Each `REPLACE_…` value is set per person.

| Setting                     | Where                              | What goes there                                                                                                |
| --------------------------- | ---------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `REPLACE_SLACK_CHANNEL`     | `SLACK_CHANNEL` in `config.ts`     | Channel for the recap. Look up its ID with their Slack connection. Their member ID sends a DM to preview first |
| `REPLACE_TEAM_LABEL`        | `TEAM_LABEL` in `config.ts`        | What to call the team in the header, such as "the content team"                                                |
| `REPLACE_TEAM_MEMBER_NAMES` | `TEAM_MEMBER_NAMES` in `config.ts` | Comma-separated teammate names Glean should search for                                                         |

Also ask when the recap should run and set `dow`, `hod` and `timezone_override` in `triggers/every-week.ts`. Tune `WIN_KEYWORDS` when their wins use different words. Change `RECAP_INSTRUCTIONS` for tone; any example voice in their docs is only an example, not copied wording.

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `glean` to the user's Glean connection, `slack` to their Slack connection, and `ai` to AI by Zapier.
2. **Source:** publish `workflow.ts`, `config.ts`, and `lib/glean-hits.ts`, with the `REPLACE_` values set to the user's answers. `triggers/every-week.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them. The trigger file names the app by its slug; for the trigger's `selected_api`, call `search_triggers` with that slug, find the row whose `key` is the trigger's `event`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** inspect Glean `search`, Slack `channel_message` and `direct_message`, and AI by Zapier `get_completion` with the user's connections before the first test run.

## Test it

Run a draft test (`run_workflow_draft` in Zapier MCP) with `SLACK_CHANNEL` set to a test channel the user owns. The schedule trigger sends nothing the Zap reads, so any input works:

```json
{}
```

Set `TEAM_MEMBER_NAMES` to two or three names that return hits in their Glean. Confirm the Slack message credits real wins, every link opens the cited document, and nothing personal appears. The user deletes the test post, not the agent.

## Notes

- Glean must already index Slack, Drive, Docs, and whatever else holds the team's work. Hits depend on what Glean can see and how teammates name things.
- Glean query syntax varies by company. Test the query in Glean's own search bar before publishing; adjust `WIN_KEYWORDS` or names if results are noisy.
- The recap only knows what Glean returned this run. Teammates can add wins in the thread after it posts.
- Glean is a premium app on Zapier. This Zap needs a plan that includes premium apps and Zaps.
