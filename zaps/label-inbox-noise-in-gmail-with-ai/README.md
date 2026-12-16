# Label inbox noise in Gmail with AI

Each new inbox email is checked with AI; low-value notification mail gets the Inbox Noise label so messages that need you stand out.

**Apps:** Gmail, AI by Zapier

**Based on:** a Zap Anika Gupta built at Zapier

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/label-inbox-noise-in-gmail-with-ai

The agent follows `SKILL.md`: it asks you for your work email domain and which mailbox to watch, then builds, tests and turns on the Zap in your account.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code
- `config.ts`: its settings, including the noise label and the classification prompt; the `REPLACE_…` values are filled in for each person
- `connections/`: the accounts it uses (`gmail`, `ai`)
- `triggers/`: what starts it (`message.ts` watches new mail in the chosen mailbox)
