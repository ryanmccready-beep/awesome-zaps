# Add HubSpot form registrations to Coda and alert Slack

When an event's sign-ups live in HubSpot and the planning happens in Coda, someone ends up copying registrants from one to the other. This Zap adds each new HubSpot form submission to your Coda registrants table and posts who registered to your team's Slack channel. When the same email registers twice, it updates their row instead of adding a second one.

**Apps:** HubSpot, Coda, Slack

**Based on:** a Zap Cailin Nolte built at Zapier

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/add-hubspot-form-registrations-to-coda-and-alert-slack

The agent follows `SKILL.md`: it asks which form, Coda table and Slack channel to use, matches your form's fields to your table's columns, then builds, tests and turns on the Zap in your account.

## Make it yours

Ask your agent to add any of these once the basic version works:

- **Flag the ones to watch:** have AI by Zapier check each registrant's company against your target accounts and mark the match in the alert.
- **Count toward a goal:** add the running total of registrants to each alert, so the team sees how close the event is to full.
- **Send the welcome:** email each new registrant the event details from Gmail.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code
- `config.ts`: its settings, including which form field goes to which Coda column; the `REPLACE_…` values are filled in for each person
- `connections/`: the accounts it uses (`hubspot`, `coda`, `slack`)
- `triggers/`: what starts it
