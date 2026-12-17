---
name: share-new-youtube-videos-to-every-buffer-channel
description: Build a Zap on Zapier that watches your YouTube channel for new uploads and, for each video, has AI by Zapier write a channel-specific social post and adds it to every Buffer channel you list. Use when you publish on YouTube and want each network's copy written for you instead of posting the same blurb everywhere.
license: MIT
metadata:
  author: zapier
  summary: "Each new YouTube upload becomes a tailored social post added to your Buffer queue on every channel you choose. AI writes the copy; Buffer holds the posts until they go out."
  apps: "YouTube, Buffer, AI by Zapier"
  category: "Marketing"
  job: "Social media management"
  keywords: "creator, cross-posting"
---

# Share new YouTube videos to every Buffer channel

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/share-new-youtube-videos-to-every-buffer-channel. Read the files there if this skill was installed on its own.

## What it does

1. **Trigger:** a new video is uploaded to your YouTube channel in `triggers/video-channel.ts` (`youtube`, `video_channel`).
2. For **each channel** in `BUFFER_CHANNELS` (`config.ts`), **AI by Zapier** reads the video's title, description and link (up to `MAX_DESCRIPTION_CHARS` of the description) and writes one post suited to that channel's label (for example LinkedIn or X).
3. **Buffer** adds each post to that channel's queue with **Add to Queue**, with the video link at the end of the post text.

## Ask the user

Each `REPLACE_…` value is set per person. Resolve names to IDs with the user's own connections; don't ask them to paste an ID you can look up.

| Setting                                                     | Where                                         | What goes there                                                                                                              |
| ----------------------------------------------------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `REPLACE_YOUTUBE_CHANNEL`                                   | `triggers/video-channel.ts`                   | The YouTube channel to watch, in the form `channel/UC…` from their YouTube connection                                        |
| `BUFFER_ORGANIZATION_ID`                                    | `config.ts`                                   | The Buffer organization that owns their channels. Look it up with their Buffer connection                                    |
| `REPLACE_BUFFER_CHANNEL_ID`, `REPLACE_BUFFER_CHANNEL_LABEL` | `config.ts`, each object in `BUFFER_CHANNELS` | One Buffer channel ID and its plain-language name (for example `LinkedIn` or `X`). Add another object for each extra channel |
| `BRAND_VOICE`                                               | `config.ts`                                   | Optional: one sentence on how their brand should sound on social. Leave empty for a neutral professional tone                |

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `youtube` and `buffer` to the user's connections. `ai` needs no account of its own.
2. **Source:** publish `workflow.ts` and `config.ts`, with each `REPLACE_…` replaced by the user's answer. `triggers/video-channel.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them. The trigger file names the app by its slug; for the trigger's `selected_api`, call `search_triggers` with that slug, find the row whose `key` is `video_channel`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** sample the YouTube trigger on the user's channel and inspect the AI by Zapier `get_completion` action and the Buffer `update` (Add to Queue) action before the first test run. Confirm the sample has `title` and `id` or `play_url`, and that `description` matches what the channel sends. Confirm the Buffer step lists `text` and `attachment` for the selected channel with `method` set to **Add to Queue**.

## Test it

Run a draft test (`run_workflow_draft` in Zapier MCP) with the user's YouTube channel in the trigger and every channel they want posts on listed in `BUFFER_CHANNELS`. Use a recent upload from their channel (or this example shape if the channel is quiet):

```json
{
  "id": "example11id",
  "title": "[install-test] Example video title",
  "description": "A short description of the video for the test.",
  "play_url": "https://www.youtube.com/watch?v=example11id"
}
```

Confirm that each run creates one new **queued** post in Buffer on the matching channel, that the post text mentions the title and includes the link, and that the attachment field holds the video URL. The user deletes the test posts in Buffer, not the agent.

## Notes

- Each new video runs one AI call per channel in `BUFFER_CHANNELS`. Long lists of channels mean more AI tasks per upload.
- Video thumbnails are not attached in this version; add them in Buffer or extend the Zap later for networks that require an image.
- Never commit a real organization ID, channel ID, or YouTube channel value.
