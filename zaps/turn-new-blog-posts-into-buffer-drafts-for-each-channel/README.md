# Turn new blog posts into Buffer drafts for each channel

Each new post from your blog's RSS feed gets a channel-specific social post from AI, saved as a Buffer draft on every channel you list.

**Apps:** RSS by Zapier, Buffer, AI by Zapier

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me a Zap that turns each new post in my blog's RSS feed into a Buffer draft written for each channel. Read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/turn-new-blog-posts-into-buffer-drafts-for-each-channel

The agent follows `SKILL.md`: it asks you for your blog feed, your Buffer organization and channels, then builds, tests and turns on the Zap in your account.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code
- `config.ts`: its settings; the `REPLACE_…` values are filled in for each person
- `connections/`: the accounts it uses (`buffer`, `ai`)
- `triggers/`: what starts it
