---
name: send-wordpress-posts-to-buffer-by-category
description: Build a Zap on Zapier that watches your WordPress site for new posts and adds each one to the Buffer channels you chose for its category, with the post link and featured image when the post has one. Use when you publish several topics on one site and each topic should land on a different set of social channels.
license: MIT
metadata:
  author: zapier
  summary: "Each new WordPress post is queued in Buffer only on the channels tied to its category, with the article link and featured image when one exists."
  apps: "WordPress, Buffer"
  category: "Marketing"
  job: "Social media management"
  keywords: "publishing, syndication"
---

# Send WordPress posts to Buffer by category

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/send-wordpress-posts-to-buffer-by-category. Read the files there if this skill was installed on its own.

## What it does

1. **Trigger:** a new post is published on WordPress (`wordpress`, `post`). The trigger watches the standard `posts` type with status `publish`, set in `triggers/post.ts`.
2. **Workflow** reads the post's category field (`POST_CATEGORY_FIELD` in `config.ts`) and looks up matching rows in `CATEGORY_ROUTES`. If none match, the run stops and returns `no-mapped-category`.
3. For **each Buffer channel** listed for those categories, **Buffer** runs **Add to Queue** with the post title, excerpt, and link, plus the featured image when the post includes one. Only categories you list in `CATEGORY_ROUTES` get a route.

## Ask the user

Each `REPLACE_…` value is set per person. Resolve names to IDs with the user's own connections; don't ask them to paste an ID you can look up.

| Setting                                                                                                                                                                          | Where                                         | What goes there                                                                                                                                                                                                     |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BUFFER_ORGANIZATION_ID`                                                                                                                                                         | `config.ts`                                   | The Buffer organization that owns their channels                                                                                                                                                                    |
| `REPLACE_WORDPRESS_CATEGORY_NAME`, `REPLACE_BUFFER_CHANNEL_ID`                                                                                                                   | `config.ts`, each object in `CATEGORY_ROUTES` | The category as the sample post's category field carries it (a name, a slug or a numeric ID) and one Buffer channel ID for that category. Copy the object for more categories or more channels on the same category |
| `REPLACE_POST_ID_FIELD`, `REPLACE_POST_TITLE_FIELD`, `REPLACE_POST_LINK_FIELD`, `REPLACE_POST_EXCERPT_FIELD`, `REPLACE_POST_CATEGORY_FIELD`, `REPLACE_POST_FEATURED_IMAGE_FIELD` | `config.ts`                                   | Field names from a sample New Post trigger run on their site (common names are listed in the comments there)                                                                                                        |

Ask which WordPress site publishes the posts and which Buffer account holds the channels.

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `wordpress` to the user's WordPress connection for the site they publish on, and `buffer` to their Buffer connection.
2. **Source:** publish `workflow.ts`, `config.ts`, and `lib/route-post.ts`, with each `REPLACE_…` replaced by the user's answers. `triggers/post.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them. The trigger file names the app by its slug; for the trigger's `selected_api`, call `search_triggers` with that slug, find the row whose `key` is `post`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** publish one test post on the user's site (or pull a recent one into the trigger sample), note the output field names, and set every `REPLACE_POST_…` field in `config.ts` to match. Check whether the sample's category field holds names, slugs or numeric IDs, list their WordPress categories and Buffer channels, then fill `CATEGORY_ROUTES` in the same form the sample uses. Inspect the Buffer `update` (Add to Queue) action with their connection and confirm `text`, `attachment`, `image`, and `image_alttext` appear for the channels they use.

## Test it

Run a draft test (`run_workflow_draft` in Zapier MCP) after field names and `CATEGORY_ROUTES` match a real published post. Use a post in a mapped category, or this example shape:

```json
{
  "id": "9001",
  "post_title": "[install-test] Winter product roundup",
  "post_url": "https://example.com/blog/winter-roundup",
  "post_excerpt": "Short preview text for the test post.",
  "categories": "Product news",
  "featured_image": "https://example.com/blog/winter-roundup.jpg"
}
```

Set `CATEGORY_ROUTES` so `Product news` maps to one test channel before you run. Confirm one new item appears in that channel's Buffer queue with the title, link, and image URL. The user deletes the test queue item in Buffer, not the agent.

## Notes

- A post with several categories queues once per mapped channel, even when two categories share a channel.
- **Build V2 (example, not in this template):** send the post's WordPress tags as Buffer tags on each queued item.
- Never commit a real organization ID, channel ID, or WordPress field map from a live site.
