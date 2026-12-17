# Create monthly investor update and assign drafting task

Each month, a dated investor update is created from your template, a drafting task links to it, and your collaborators get the link so the report is ready to review.

**Apps:** Schedule by Zapier, Google Docs, ClickUp, Email by Zapier

![Demo: Claude builds this Zap from a prompt and this template's link, then on the first of the month a Google Doc for the update is made and a ClickUp task assigns the draft](https://gist.githubusercontent.com/ryanmccready-beep/d33609b8e6ac0f3010bb335d6e037852/raw/47602efcd83e3605cf32007958acf4fc25f339a2/create-monthly-investor-update-and-assign-drafting-task.gif)

**Based on:** [Create monthly investor update and assign drafting task](https://zapier.com/automations/executives/investor-board-reporting/investor-update-distribution/create-monthly-investor-update-and-assign-drafting-task) on zapier.com

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/create-monthly-investor-update-and-assign-drafting-task

The agent follows `SKILL.md`: it asks you for your template document, output folder, ClickUp workspace and drafting owner, and who gets the ready email, then builds, tests and turns on the Zap in your account.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code
- `config.ts`: its settings; the `REPLACE_…` values are filled in for each person
- `connections/`: the accounts it uses (`clickup`, `google-docs`)
- `triggers/`: what starts it
