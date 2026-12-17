# Track your action items from Granola notes by creating Asana tasks

Each new Granola meeting note is read by AI, and every action item in it becomes an Asana task with its priority, due date and source meeting.

**Apps:** Granola, AI by Zapier, Asana

![Demo: Claude builds this Zap from a prompt and this template's link, then each action item from a Granola meeting becomes an Asana task with a due date](https://gist.githubusercontent.com/ryanmccready-beep/d33609b8e6ac0f3010bb335d6e037852/raw/47602efcd83e3605cf32007958acf4fc25f339a2/create-asana-tasks-from-granola-action-items.gif)

**Based on:** [Track your action items from Granola notes by creating Asana tasks](https://zapier.com/templates/details/turn-granola-notes-into-tasks) on zapier.com

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/create-asana-tasks-from-granola-action-items

The agent follows `SKILL.md`: it asks you for your Granola folder and your Asana project, then builds, tests and turns on the Zap in your account.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code
- `config.ts`: its settings; the `REPLACE_…` values are filled in for each person
- `connections/`: the accounts it uses (`granola`, `ai`, `asana`)
- `triggers/`: what starts it
