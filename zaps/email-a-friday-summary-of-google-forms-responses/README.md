# Email a Friday summary of Google Forms responses

Every Friday, you get one email listing the past week's Google Forms responses from your tracker sheet, each answer under its question.

**Apps:** Google Forms, Google Sheets, Gmail, Schedule by Zapier

Google Forms puts each new response in a row of your tracker sheet once the form is linked to it; the Zap adds the Friday summary.

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/email-a-friday-summary-of-google-forms-responses

The agent follows `SKILL.md`: it checks that your form sends its responses to your tracker sheet, asks where the summary should go and what time on Friday, then builds, tests and turns on the Zap in your account.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code, including the email's layout
- `config.ts`: its settings; the `REPLACE_…` values are filled in for each person
- `lib/timestamps.ts`: reads a form's Timestamp in the spreadsheet's time zone and date order
- `connections/`: the accounts it uses (`google-sheets`, `gmail`)
- `triggers/`: what starts it
