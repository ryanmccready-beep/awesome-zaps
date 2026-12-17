---
name: turn-new-blog-posts-into-buffer-drafts-for-each-channel
description: Build a Zap on Zapier that watches your blog's RSS feed and, for each new post, has AI by Zapier write a channel-specific social post and saves it as a Buffer draft on every Buffer channel you list. Use when you publish to a blog and want first-pass social copy in Buffer without rewriting the same link for each network.
license: MIT
metadata:
  author: zapier
  summary: "Each new article from your blog feed becomes a tailored social post saved as a Buffer draft on every channel you choose. AI writes the copy; Buffer holds the drafts until you review."
  apps: "RSS by Zapier, Buffer, AI by Zapier"
  category: "Marketing"
  job: "Social media management"
  keywords: "syndication, repurpose"
---

# Turn new blog posts into Buffer drafts for each channel

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/turn-new-blog-posts-into-buffer-drafts-for-each-channel. Read the files there if this skill was installed on its own.

## What it does

1. **Trigger:** a new item appears in the blog RSS feed in `triggers/new-feed-item.ts` (`rss`, `new_feed`, one feed URL).
2. For **each channel** in `BUFFER_CHANNELS` (`config.ts`), **AI by Zapier** reads the item's title, link and text (up to `MAX_ITEM_CHARS`) and writes one post suited to that channel's label (for example LinkedIn or X).
3. **Buffer** saves each post with **Save as Draft** on that channel, with the article link at the end of the post text.

## Ask the user

Each `REPLACE_…` value is set per person. Resolve names to IDs with the user's own connections; don't ask them to paste an ID you can look up.

| Setting                                                     | Where                                         | What goes there                                                                                                              |
| ----------------------------------------------------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `REPLACE_BLOG_FEED_URL`                                     | `triggers/new-feed-item.ts`                   | The blog's RSS or Atom feed URL. Open it in a browser and confirm it shows a feed document, not the site homepage            |
| `BUFFER_ORGANIZATION_ID`                                    | `config.ts`                                   | The Buffer organization that owns their channels. Look it up with their Buffer connection                                    |
| `REPLACE_BUFFER_CHANNEL_ID`, `REPLACE_BUFFER_CHANNEL_LABEL` | `config.ts`, each object in `BUFFER_CHANNELS` | One Buffer channel ID and its plain-language name (for example `LinkedIn` or `X`). Add another object for each extra channel |
| `BRAND_VOICE`                                               | `config.ts`                                   | Optional: one sentence on how their brand should sound on social. Leave empty for a neutral professional tone                |

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `buffer` to the user's Buffer connection. `rss` and `ai` need no account of their own.
2. **Source:** publish `workflow.ts` and `config.ts`, with each `REPLACE_…` replaced by the user's answer. `triggers/new-feed-item.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them. The trigger file names the app by its slug; for the trigger's `selected_api`, call `search_triggers` with that slug, find the row whose `key` is `new_feed`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** sample the RSS trigger on the user's blog feed and inspect the AI by Zapier `get_completion` action and the Buffer `update` (Add to Queue) action before the first test run. Feeds differ in where they put an item's text, so confirm the sample has `title` and `link` and one of `content`, `description` or `summary`, and fix any key in `workflow.ts` that doesn't match. Confirm the Buffer step lists `text` and `attachment` for the selected channel with `method` set to **Save as Draft**.

## Test it

Run a draft test (`run_workflow_draft` in Zapier MCP) with the user's real feed URL in the trigger and every channel they want drafts on listed in `BUFFER_CHANNELS`. Use one recent post from their feed (or this example shape if the feed is quiet):

```json
{
  "title": "[install-test] How teams ship faster with automation",
  "link": "https://example.com/blog/ship-faster",
  "description": "A short summary of the article for the test."
}
```

Confirm that each run creates one new **draft** in Buffer on the matching channel, that the post text mentions the title and includes the link, and that the attachment field holds the article URL. The user deletes the test drafts in Buffer, not the agent.

## Notes

- Each new feed item runs one AI call per channel in `BUFFER_CHANNELS`. Long lists of channels mean more AI tasks per post.
- Featured images are not attached in this version; add them in Buffer or extend the Zap later for networks that require an image.
- Never commit a real organization ID, channel ID, or feed URL.
