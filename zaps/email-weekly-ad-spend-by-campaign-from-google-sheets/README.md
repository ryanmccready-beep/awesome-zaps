# Weekly ad spend by campaign, with an over-budget email

Every Monday, one email tells you which campaigns went over their weekly budget last week, followed by each campaign's spend from your Google Sheet.

**Apps:** Google Sheets, Gmail, Schedule by Zapier

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/email-weekly-ad-spend-by-campaign-from-google-sheets

The agent follows `SKILL.md`: it asks for your spend sheet, its spend and budget tabs, your time zone and where the email goes, then builds, tests and turns on the Zap in your account.

It works with spend from any ad platform, as long as it lands in the sheet as one row per campaign per day.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code
- `config.ts`: its settings, including which columns hold the date, campaign, spend and budget; the `REPLACE_…` values are filled in for each person
- `connections/`: the accounts it uses (`google-sheets`, `gmail`)
- `triggers/`: what starts it
