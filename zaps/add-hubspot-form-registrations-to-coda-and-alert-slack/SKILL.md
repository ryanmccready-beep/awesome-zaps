---
name: add-hubspot-form-registrations-to-coda-and-alert-slack
description: Build a Zap on Zapier that adds each new submission of a HubSpot event registration form to a Coda registrants table, updating the row when the same email registers again, and posts the registration to a Slack channel. Use when an events team takes sign-ups through a HubSpot form and tracks registrants in Coda.
license: MIT
metadata:
  author: zapier
  summary: "Each sign-up on your HubSpot registration form lands in your Coda registrants table, and your team's Slack channel hears who registered."
  apps: "HubSpot, Coda, Slack"
  category: "Marketing"
  job: "Lead management"
---

# Add HubSpot form registrations to Coda and alert Slack

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/add-hubspot-form-registrations-to-coda-and-alert-slack. Read the files there if this skill was installed on its own.

## What it does

1. **Trigger:** someone submits the event's HubSpot registration form (`hubspot`, `form_submission_resthook_v3`).
2. **Workflow** maps each answer in `FIELDS` from its form label to its Coda column. A submission with no value for `KEY_COLUMN` (the email) is skipped.
3. **Coda** adds the registrant to the table through Coda's API, matched on `KEY_COLUMN`. When the same email registers again, Coda updates that row instead of adding a second one.
4. **Slack** posts the person's name, the other answers and a link to the Coda doc to `SLACK_CHANNEL` as `BOT_NAME`.

The Zap only reads HubSpot. It never changes a contact, the form or anything else there.

## Ask the user

Each `REPLACE_…` value is set per person. Resolve names to IDs with the user's own connections; don't ask them to paste an ID you can look up.

| Setting         | Where                         | What goes there                                      |
| --------------- | ----------------------------- | ---------------------------------------------------- |
| `form_guid`     | `triggers/form-submission.ts` | The HubSpot form people register with                |
| `CODA_DOC_ID`   | `config.ts`                   | The Coda doc that holds the registrants table        |
| `CODA_TABLE`    | `config.ts`                   | The registrants table's ID or exact name in that doc |
| `SLACK_CHANNEL` | `config.ts`                   | The channel that hears about new registrations (C…)  |
| `EVENT_NAME`    | `config.ts`                   | The event's name as the alert should say it          |

Then go through `FIELDS` with the user: each form label next to the Coda column it goes to. Remove fields their form doesn't have, add any it does, and make sure `KEY_COLUMN` and `NAME_COLUMNS` name columns in that list.

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `hubspot` to the user's HubSpot connection, `coda` to their Coda connection and `slack` to their Slack connection.
2. **Source:** publish `workflow.ts` and `config.ts`, with each `REPLACE_…` replaced by the user's answer. `triggers/form-submission.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them. The trigger file names the app by its slug; for the trigger's `selected_api`, call `search_triggers` with that slug, find the row whose `key` is the trigger's `event`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** before the first test run, sample the HubSpot `form_submission_resthook_v3` trigger with the user's connection and form. Confirm each `form` label in `FIELDS` matches a key in the sample, and fix any that don't. Read the Coda table's columns (`GET /docs/{docId}/tables/{table}/columns`) and confirm each `column` name matches one exactly.

## Test it

Point `SLACK_CHANNEL` at a test channel (C…) for the test. The Slack step posts to channels only, so a DM won't work. Run this sample as a draft test (`run_workflow_draft` in Zapier MCP), using the labels in `FIELDS` as the keys:

```json
{
  "id": "test-1",
  "Email": "install-test@example.com",
  "First Name": "Test",
  "Last Name": "Registrant",
  "Company Name": "Example Co",
  "Job Title": "Operations lead"
}
```

Confirm a row for install-test@example.com shows up in the Coda table with every field filled in, and that the Slack alert names Test Registrant with the company and job title. Run the same sample again and confirm the table still has one row for that email. Delete the test row from Coda, and put `SLACK_CHANNEL` back before publishing.

## Notes

- Coda adds rows a few seconds after the API accepts them, so the row can lag the Slack alert.
- A sign-up with no email is skipped, since there'd be nothing to match a repeat registration on.
- Running more than one event? Build one copy of this Zap per form, each with its own table and `EVENT_NAME`.
