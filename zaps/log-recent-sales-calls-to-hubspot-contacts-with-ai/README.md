# Log recent sales calls to HubSpot contacts with AI

On demand, your latest Fathom sales calls get a one-line AI summary logged as a HubSpot note on the contact who attended.

**Apps:** Fathom, HubSpot, AI by Zapier

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/log-recent-sales-calls-to-hubspot-contacts-with-ai

The agent follows `SKILL.md`: it asks for your Fathom trigger scope, company email domain, and HubSpot owner email, then builds, tests, and turns on the Zap in your account.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code
- `config.ts`: its settings; the `REPLACE_…` values are filled in for each person
- `lib/fathom-call.ts`: pure helpers that read Fathom transcript records and pick external attendees
- `connections/`: the accounts it uses (`fathom`, `hubspot`, `ai`)
