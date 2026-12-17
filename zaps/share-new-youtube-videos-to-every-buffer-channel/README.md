# Share new YouTube videos to every Buffer channel

Each new YouTube upload gets a channel-specific social post from AI and is added to your Buffer queue on every channel you list, so you are not rewriting the same video link for each network.

**Apps:** YouTube, Buffer, AI by Zapier

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me a Zap that shares each new YouTube video on all my Buffer channels, with a post written for each one. Read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/share-new-youtube-videos-to-every-buffer-channel

The agent follows `SKILL.md`: it asks you for your YouTube channel, your Buffer organization and channels, then builds, tests and turns on the Zap in your account.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code
- `config.ts`: its settings; the `REPLACE_…` values are filled in for each person
- `connections/`: the accounts it uses (`youtube`, `buffer`)
- `triggers/`: what starts it (`video-channel.ts`)
