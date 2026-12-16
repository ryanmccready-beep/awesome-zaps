# Weekday Slack waiting list

On weekday mornings, you get a Slack DM of mentions and DMs you have not replied to lately, and the run skips days when Google Calendar shows you out of office.

**Apps:** Slack, Google Calendar, Schedule by Zapier

**Based on:** a build by John Pena-Meyer

## Install

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/dm-yourself-weekday-unanswered-slack-mentions-and-dms

The agent follows `SKILL.md`: it asks when you want the morning list, connects Slack and Google Calendar, then builds, tests and turns on the Zap in your account.

## Files

- `workflow.ts` — calendar out-of-office check, Slack search, and the waiting-list message
- `config.ts` — lookback window, search limits, bot name, optional channel delivery, timezone for "today"
- `lib/slack-open-loops.ts` — Slack search helpers for unanswered mentions and DMs
- `connections/` — Slack and Google Calendar account aliases
- `triggers/every-day.ts` — weekday morning schedule
- `SKILL.md` — full build and test steps for an agent
