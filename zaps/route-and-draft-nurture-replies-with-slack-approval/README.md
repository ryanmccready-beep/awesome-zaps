# Route and draft nurture email replies with Slack approval

Every reply to your nurture emails gets routed and drafted by AI with the thread and Salesforce context, and only sends from Gmail after you approve it in Slack.

**Apps:** Gmail, Salesforce, AI by Zapier, Slack

![Demo: Claude builds this Zap from a prompt and this template's link, then a reply to a nurture email gets a drafted answer posted in Slack for approval before it sends](https://gist.githubusercontent.com/ryanmccready-beep/d33609b8e6ac0f3010bb335d6e037852/raw/47602efcd83e3605cf32007958acf4fc25f339a2/route-and-draft-nurture-replies-with-slack-approval.gif)

**Based on:** [How a GTM engineer at Proof runs inbound sales replies without opening the Zapier editor](https://zapier.com/blog/proof-next-gen-zaps/) on zapier.com

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/route-and-draft-nurture-replies-with-slack-approval

The agent follows `SKILL.md`. It asks you which Gmail label your nurture replies get, which Slack channel approves drafts and a few lines about your product, then builds, tests and turns on the Zap in your account.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code
- `config.ts`: its settings; the `REPLACE_…` values are filled in for each person
- `triggers/new-labeled-email.ts`: what starts it (a reply gets your nurture label in Gmail)
- `connections/`: the accounts it uses (`gmail`, `salesforce`, `slack`)
