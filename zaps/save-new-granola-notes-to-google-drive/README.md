# Save new Granola notes to Google Drive

Every hour, your new Granola notes are saved to a Google Drive folder you choose as Markdown files with the meeting summary and transcript. Notes others shared with you are included. Files you already backed up are skipped so nothing is written twice.

**Apps:** Granola, Google Drive, Schedule by Zapier

**Needs:** Granola Business or Enterprise. The free plan has no API access, and the Zap reads your notes through Granola's API.

**Based on:** a Zap Cortney Hickey built at Zapier

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/save-new-granola-notes-to-google-drive

The agent follows `SKILL.md`: it asks you for a Granola API key and the Google Drive folder that receives the files, then builds, tests and turns on the Zap in your account.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code
- `config.ts`: its settings; the `REPLACE_…` values are filled in for each person
- `lib/markdown.ts`: builds each file name and Markdown body
- `connections/`: the accounts it uses (`google-drive`)
- `triggers/`: what starts it
