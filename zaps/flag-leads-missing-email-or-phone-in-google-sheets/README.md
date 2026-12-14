# Flag leads missing an email or phone in Google Sheets

Every weekday morning, each lead in your Google Sheet with no email or no phone number gets a follow-up note beside it saying what to ask for.

**Apps:** Google Sheets, Schedule by Zapier

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/flag-leads-missing-email-or-phone-in-google-sheets

The agent follows `SKILL.md`: it asks you for your leads sheet and which columns hold the name, email, phone and notes, then builds, tests and turns on the Zap in your account.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code, including the text of each follow-up note
- `config.ts`: its settings, including which column is which; the `REPLACE_…` values are filled in for each person
- `connections/`: the account it uses (`google-sheets`)
- `triggers/`: what starts it
