---
name: post-ready-labelled-gitlab-merge-requests-to-slack
description: Build a Zap on Zapier that catches GitLab merge request webhooks and posts each ready, labelled merge request to a Slack reviews channel, skipping links already in recent channel history. Use when labelled merge requests should land in a team review queue within seconds instead of waiting for a digest or manual paste.
license: MIT
metadata:
  author: zapier
  summary: "When GitLab sends a merge request webhook and the merge request is ready with your required labels, a Zap posts it to your Slack reviews channel, unless that link was already there recently."
  apps: "Webhooks by Zapier, GitLab, Slack"
  category: "Engineering"
  job: "Dev ops"
  keywords: "code review, MR queue"
---

# Post ready, labelled GitLab merge requests to Slack

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/post-ready-labelled-gitlab-merge-requests-to-slack. Read the files there if this skill was installed on its own.

## What it does

1. **Trigger:** GitLab posts merge request events to a Webhooks by Zapier catch hook (`webhook`, `hook_v2`). In each GitLab project or group, add a webhook for **Merge request events** and paste in the catch-hook URL after the Zap is published.
2. **Filter (in code):** The payload must be a GitLab `merge_request` event for an open, non-draft merge request that already has every label in `REQUIRED_LABELS`. The event must be a new ready merge request or a label or draft change that makes it ready (for example opened, reopened, marked ready, or labels updated).
3. **GitLab:** The merge request is read again from the API so labels and draft state match GitLab, not only the webhook snapshot.
4. **Slack history:** Recent messages in the reviews channel are scanned (up to three pages). If the merge request URL is already there, the run stops so a hand-posted link is not duplicated.
5. **Slack:** One message goes to the reviews channel with the ticket key (when the title starts with one), a link to the merge request, the author, and the repository.

## Ask the user

Each `REPLACE_…` value is set per person. Resolve channel names to IDs with the user's Slack connection; don't ask them to paste an ID you can look up.

| Setting           | What goes there                                                                                                                              |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `SLACK_CHANNEL`   | The channel that receives review requests, looked up from the user's Slack connection. The Slack app must be in that channel.                |
| `REQUIRED_LABELS` | Comma-separated GitLab label names that must **all** be present before a merge request is posted (for example `needs-review,team-platform`). |

Also confirm with them:

- Which GitLab projects should call the hook (each needs a merge request webhook).
- Whether they want a different bot name or emoji (`SLACK_BOT_NAME`, `SLACK_BOT_ICON` in `config.ts`).

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `slack` and `gitlab` to the user's connections. Webhooks by Zapier needs no connection.
2. **Source:** publish `workflow.ts`, `lib/gitlab-webhook.ts`, and `config.ts`, with each `REPLACE_…` replaced by the user's answers. `triggers/hook.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them. The trigger file names the app by its slug; for the trigger's `selected_api`, call `search_triggers` with that slug, find the row whose `key` is the trigger's `event`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** inspect the Slack `channel_message` action with the user's connection before the first test run, and fix any key in `workflow.ts` that doesn't match.

## Test it

Use a **test** Slack channel, not the team's live reviews channel. Point `SLACK_CHANNEL` at that channel for the draft test.

Run a draft test (`run_workflow_draft` in Zapier MCP) with a GitLab merge request webhook body. Use a real `project.id` and `object_attributes.iid` from a merge request the user's GitLab connection can read, and set `REQUIRED_LABELS` in the draft `config.ts` to labels that merge request actually has. Example shape (replace ids, labels, and URLs):

```json
{
  "object_kind": "merge_request",
  "object_attributes": {
    "id": 1,
    "iid": 99,
    "title": "[install-test] Example: improve review queue",
    "state": "opened",
    "action": "update",
    "draft": false,
    "work_in_progress": false,
    "url": "https://gitlab.com/example/group/example-repo/-/merge_requests/99"
  },
  "project": {
    "id": 12345678,
    "path_with_namespace": "example/group/example-repo"
  },
  "labels": [{ "title": "needs-review" }, { "title": "team-platform" }],
  "changes": {
    "labels": { "previous": [], "current": [{ "title": "needs-review" }] }
  }
}
```

Check that one message appears in the test channel with the merge request link. Run again with the same payload and confirm the run finishes as skipped with reason `merge-request-link-already-in-channel-history` after the first post. If run-status tools are not available, read the test channel in Slack directly. Ask the user to delete the test message; the agent does not delete it. Then publish, turn the trigger on, and give the user the catch-hook URL for GitLab.

## Notes

- Anyone with the webhook URL can start this workflow. Treat the catch-hook URL as a secret.
- This template does not add labels, comment on merge requests, or run on a schedule. Teams that need auto-labelling or an hourly sweep usually run a second Zap or extend the code.
- The public version leaves out internal deduplication tables, monolith label prompts, and AI thread summaries from the warehouse build this template is based on.
- GitLab's webhook field names vary slightly by version; if a run skips with `no-gitlab-webhook-event`, compare the trigger's sample payload to `lib/gitlab-webhook.ts` and adjust parsing if needed.
