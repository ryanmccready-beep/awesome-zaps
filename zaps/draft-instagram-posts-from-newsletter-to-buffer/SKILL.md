---
name: draft-instagram-posts-from-newsletter-to-buffer
description: Build a Zap on Zapier that drafts three Instagram posts from each new newsletter issue and adds them to Buffer, queueing posts that have an image and saving the rest as drafts. Use when a newsletter goes out on a schedule and you want Instagram captions ready in Buffer without rewriting the whole issue by hand.
license: MIT
metadata:
  author: zapier
  summary: "Each new newsletter issue becomes three Instagram posts in Buffer, with images from the issue when they exist."
  apps: "RSS by Zapier, AI by Zapier, Buffer"
  category: "Marketing"
  job: "Social media marketing"
  keywords: "Substack, Beehiiv, caption"
---

# Draft the week's Instagram posts from a newsletter and queue them in Buffer

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/draft-instagram-posts-from-newsletter-to-buffer. Read the files there if this skill was installed on its own.

## What it does

1. **Trigger:** a new item appears in the newsletter's RSS feed (`rss`, `multi_feed`). Most newsletters publish a public RSS or Atom URL; that feed URL is set on the trigger.
2. **Workflow** pulls plain text from the issue and collects image URLs from the feed item's enclosure, media or thumbnail, then from the issue HTML.
3. **AI by Zapier** drafts exactly three Instagram captions in the user's voice, each with a different angle. It may attach one image URL from the issue per post when a good match exists.
4. **Buffer** adds each post to the user's Instagram channel on **Add to Queue**. Posts with an image land in the queue; posts without an image are saved as drafts until someone adds art. The issue link, when used, sits in the caption text (Buffer has no separate link field).

## Ask the user

Each `REPLACE_…` value is set per person.

| Setting                          | Where                                        | What goes there                                                               |
| -------------------------------- | -------------------------------------------- | ----------------------------------------------------------------------------- |
| `REPLACE_NEWSLETTER_RSS_URL`     | `urls` in `triggers/new-newsletter-issue.ts` | Public RSS or Atom URL for their newsletter                                   |
| `REPLACE_BUFFER_ORGANIZATION_ID` | `BUFFER_ORGANIZATION_ID` in `config.ts`      | Buffer organization ID from the Add to Queue step                             |
| `REPLACE_BUFFER_CHANNEL_ID`      | `BUFFER_CHANNEL_ID` in `config.ts`           | Instagram channel ID in Buffer                                                |
| `REPLACE_VOICE_GUIDE`            | `VOICE_GUIDE` in `config.ts`                 | How their captions sound, plus two or three past Instagram captions they like |

Before the first test run, confirm the Instagram channel in Buffer and that `INSTAGRAM_POST_TYPE` matches what that channel expects (feed post is the default).

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `buffer` to the user's Buffer connection. `ai` uses AI by Zapier and needs no account of its own. The RSS trigger needs no connection.
2. **Source:** publish `workflow.ts`, `config.ts`, and both files in `lib/`, with the `REPLACE_` values set to the user's answers. `triggers/new-newsletter-issue.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test, and publish the workflow.
4. **Fields:** call `get_trigger_fields` for the RSS `multi_feed` trigger and run a sample read on the user's feed URL before the first test, then map any field names that differ from `workflow.ts` (title, link, description, summary, content, and the image in `raw` as an enclosure, media or thumbnail `@url`). If the sample's image sits somewhere else, add that path to `feedImageFields` in `lib/feed-images.ts`. Inspect Buffer **Add to Queue** (`update`) with the user's connection and confirm `organizationId`, `channelId`, `method`, `text`, `attachment`, `image`, `image_alttext`, and `ig_post_type` match `workflow.ts`.

## Test it

Sample the user's newsletter RSS feed with the trigger read action, then run one draft test (`run_workflow_draft` in Zapier MCP) using one real item from that sample. Label anything you create in Buffer as `[install-test]`.

Example input shape (replace field names and values with what the trigger read returns):

```json
{
  "title": "[install-test] Example newsletter issue title",
  "link": "https://example.com/newsletter/issue-12",
  "summary": "<p>Example opening paragraph from the issue.</p><img src=\"https://example.com/images/example-photo.jpg\" alt=\"Example\" />",
  "content": ""
}
```

Confirm three items land in Buffer on the Instagram channel: queued posts should have images from the sample; any post without an image should appear as a draft only.

## Notes

- RSS field names vary by platform. The installing agent should always sample the trigger on the user's feed before the first test.
- To run on a set weekday instead of when the feed updates, change the trigger to Schedule **Every Week** and add an RSS read step that fetches the latest issue before the AI step. That path is not in this template's files.
- Newsletters with no images in the feed produce draft captions only until someone adds art in Buffer.
- A person still reviews every caption and image before anything goes live.
