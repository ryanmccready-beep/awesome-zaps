# Add opportunities from membership invoices to sales team

When a membership invoice is paid in Stripe, a matching opportunity appears in Salesforce with the amount, close date and plan, linked to the customer, so the sales team sees the revenue.

**Apps:** Stripe, Salesforce

![Demo: Claude builds this Zap from a prompt and this template's link, then a paid Stripe invoice shows up as a Salesforce opportunity with its amount and plan](https://gist.githubusercontent.com/ryanmccready-beep/d33609b8e6ac0f3010bb335d6e037852/raw/47602efcd83e3605cf32007958acf4fc25f339a2/add-opportunities-from-membership-invoices-to-sales-team.gif)

**Based on:** [Add opportunities from membership invoices to sales team](https://zapier.com/automations/sales/pipeline-management/deal-tracking/add-opportunities-from-membership-invoices-to-sales-team) on zapier.com

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/add-opportunities-from-membership-invoices-to-sales-team

The agent follows `SKILL.md`: it asks you which Stripe plans count as membership, and which Salesforce record type, stage and fields to use, then builds, tests and turns on the Zap in your account.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code
- `config.ts`: its settings; the `REPLACE_…` values are filled in for each person
- `connections/`: the accounts it uses (`salesforce`, `stripe`)
- `triggers/`: what starts it
