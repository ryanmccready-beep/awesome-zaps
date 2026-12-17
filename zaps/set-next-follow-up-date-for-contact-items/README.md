# Set next follow-up date for contact items

When you update a contact's date in monday.com, the next follow-up date is set for you, one day later and never on a weekend.

**Apps:** monday.com

![Demo: Claude builds this Zap from a prompt and this template's link, then updating Last contacted in monday.com sets the next follow-up date, moving a weekend date to Monday](https://gist.githubusercontent.com/ryanmccready-beep/d33609b8e6ac0f3010bb335d6e037852/raw/47602efcd83e3605cf32007958acf4fc25f339a2/set-next-follow-up-date-for-contact-items.gif)

**Based on:** [Set next follow-up date for contact items](https://zapier.com/automations/personal-productivity/personal-crm/contact-follow-up-reminders/set-next-follow-up-date-for-contact-items) on zapier.com

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/set-next-follow-up-date-for-contact-items

The agent follows `SKILL.md`: it asks you for your contacts board and its last-contact and next-follow-up date columns, then builds, tests and turns on the Zap in your account.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code
- `config.ts`: its settings; the `REPLACE_…` values are filled in for each person
- `connections/`: the account it uses (`monday`)
- `triggers/`: what starts it
