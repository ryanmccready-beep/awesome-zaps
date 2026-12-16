---
name: label-inbox-noise-in-gmail-with-ai
description: Build a Zap on Zapier that labels low-value Gmail notification mail with AI by Zapier when it lands in your inbox, so merge requests, meeting join alerts and digest emails are grouped under one label and easier to skip. Use when automated notices fill the inbox but you still want them searchable.
license: MIT
metadata:
  author: zapier
  summary: "Each new inbox email is checked with AI; low-value notification mail gets the Inbox Noise label so real messages stand out."
  apps: "Gmail, AI by Zapier"
  category: "Personal Productivity"
  job: "Email management"
---

# Label inbox noise in Gmail with AI

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/label-inbox-noise-in-gmail-with-ai. Read the files there if this skill was installed on its own.

## What it does

1. **Trigger:** a new email arrives in the mailbox you choose (`gmail`, `message`, New Email). The inbox is the usual choice.
2. **AI by Zapier** reads the sender, subject and preview and decides whether the email is low-value notification noise (`CLASSIFY_INSTRUCTIONS`). When it is not sure, it leaves the email alone.
3. **Gmail** adds the `NOISE_LABEL` (Inbox Noise by default). The zap creates that label on the first run that needs it. Nothing is archived, deleted or marked as read.

Mail from anyone at `MY_DOMAIN` is never labeled, so a coworker's note is not treated as noise.

## Ask the user

Each `REPLACE_…` value is set per person. Resolve labels to IDs with the user's Gmail connection; do not ask them to paste an ID you can look up.

| Setting                  | Where                    | What goes there                                                                                                                |
| ------------------------ | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `REPLACE_MY_DOMAIN`      | `config.ts`, `MY_DOMAIN` | The domain of their work email, like `example.com`, so email from coworkers is never labeled. Take it from their Gmail address |
| `REPLACE_INBOX_LABEL_ID` | `triggers/message.ts`    | The mailbox to watch. Usually the inbox; look up its ID with their Gmail connection (`INBOX` is the inbox)                     |

Also review the defaults with them: `NOISE_LABEL` (the label noise mail gets; `Inbox Noise`) and the examples in `CLASSIFY_INSTRUCTIONS` if their noise looks different (for example Jira instead of GitLab).

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `gmail` to the user's Gmail connection for the inbox to watch. `ai` uses AI by Zapier and needs no account of its own.
2. **Source:** publish `workflow.ts` and `config.ts`, with each `REPLACE_…` replaced by the user's answer. `triggers/message.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them. For the trigger's `selected_api`, call `search_triggers` with `gmail`, find the row whose `key` is `message`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** inspect the Gmail `add_label` action and the AI by Zapier `get_completion` action with the user's connections before the first test run, and fix any key in `workflow.ts` that does not match.

## Test it

Test on one labeled `[install-test]` email so nothing real is changed without you checking first. Send yourself an email that reads like notification noise, for example subject `[install-test] Merge request !1234 opened` with body `Someone opened a merge request in your project. View it in your dev tool.` In the draft only, set `MY_DOMAIN` to a domain that does not match the test sender (for example `example.invalid` when the test email comes from your own address).

Run a draft test (`run_workflow_draft` in Zapier MCP) with an input that matches the fields the Gmail trigger declares:

```json
{
  "id": "EXAMPLE_MESSAGE_ID",
  "from": {
    "name": "Example Notifier",
    "email": "notify@notifications.example.com"
  },
  "subject": "[install-test] Merge request !1234 opened",
  "body_plain": "Someone opened a merge request in your project. View it in your dev tool.",
  "snippet": "Someone opened a merge request in your project."
}
```

Replace `EXAMPLE_MESSAGE_ID` with the real message ID of the test email (from Gmail or the trigger sample). Expect the run to finish with `labeled: true` and the message to show the Inbox Noise label in Gmail. Then try a sample that should not be labeled, such as a coworker asking for a decision, and expect `reason: "not-noise"`.

## Notes

- Based on a Zap Anika Gupta built at Zapier (simplified for a public template).
- The zap runs once per new email, so a busy inbox means more AI steps. It only adds a label; it does not archive or delete mail.
- Change `NOISE_LABEL` or edit `CLASSIFY_INSTRUCTIONS` when your noise types differ from the examples.
- Never commit a real message ID, label ID or domain from the user's account.
