# Nudge stalled Slack review requests with AI

You ask for a review in Slack, and the thread goes quiet, or someone says "later" and the deadline slips by. Each weekday morning, AI by Zapier reads your review threads to see whether anyone approved the work or promised a time. When one has stalled, the Zap posts a friendly nudge in the thread as you.

**Apps:** Slack, AI by Zapier, Schedule by Zapier

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/nudge-stalled-slack-review-requests-with-ai

The agent follows `SKILL.md`: it asks you when your team starts its day, then builds, tests and turns on the Zap in your account.

## Make it yours

Ask your agent to add any of these once the basic version works:

- **Draft first:** DM you each nudge to approve before it posts.
- **A second nudge:** one more follow-up a few days after the first, tagging a backup reviewer.
- **A weekly list:** a Friday DM of every review still open, with how long each has waited.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code
- `config.ts`: its settings, including how far back it looks, how long a thread sits quiet, the words that mark a review request, and the prompt that judges each thread
- `connections/`: the accounts it uses (`slack`, `ai`)
- `triggers/`: what starts it
