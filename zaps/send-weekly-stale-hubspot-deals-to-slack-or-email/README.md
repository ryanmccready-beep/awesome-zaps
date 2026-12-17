# Send weekly stale HubSpot deals to Slack or email

Every week, open HubSpot deals with no activity in 14 days roll up into one owner-grouped list in Slack or email, so reps see what needs a follow-up.

**Apps:** Schedule by Zapier, HubSpot, Slack, Gmail

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/send-weekly-stale-hubspot-deals-to-slack-or-email

The agent follows `SKILL.md`: it asks you where to send the list and which HubSpot activity field to use, then builds, tests and turns on the Zap in your account.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code
- `lib/stale-deals.ts`: groups deals by owner and formats the weekly list
- `config.ts`: its settings; the `REPLACE_…` values are filled in for each person
- `connections/`: the accounts it uses (`hubspot`, `slack`, `gmail`)
- `triggers/`: the weekly schedule (`every-week.ts`)
