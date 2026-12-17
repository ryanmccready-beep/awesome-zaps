# DM yourself new Google Forms responses in Slack

When someone submits your Google Form, you get a Slack DM with the form's name, who sent it (if the form collects emails) and each answer under its question, with a link to all responses.

**Apps:** Google Forms, Slack

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/dm-yourself-new-google-forms-responses-in-slack

The agent follows `SKILL.md`: it asks which Google Form to watch, then builds, tests and turns on the Zap in your account.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code
- `config.ts`: its settings; the `REPLACE_…` value is filled in for each person
- `connections/`: the accounts it uses (`google-forms`, `slack`)
- `triggers/`: what starts it
