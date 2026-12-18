---
name: dm-yourself-new-google-forms-responses-in-slack
description: Build a Zap on Zapier that sends the user a Slack DM each time someone submits their Google Form, with the form's name, who sent it when the form collects emails, and every answer under its question title. Use when someone runs a form of their own (a sign-up, an RSVP, a request or feedback form) and wants to see each response as it comes in, instead of checking the responses tab.
license: MIT
metadata:
  author: zapier
  summary: "Someone submits your Google Form, and you get a Slack DM with each question and their answer, plus a link to all responses."
  apps: "Google Forms, Slack"
  category: "Personal Productivity"
  job: "Task management"
  keywords: "survey, RSVP, signup, feedback, questionnaire"
---

# DM yourself new Google Forms responses in Slack

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/dm-yourself-new-google-forms-responses-in-slack. Read the files there if this skill was installed on its own.

## What it does

1. **Trigger:** a new response is submitted to the user's form (`google-forms`, `new_form_response`). The form is set on the trigger.
2. **Google Forms:** reads the form's name and its questions, in form order, so each answer can be shown under its question title. The trigger delivers each answer under a question ID with no title.
3. **Code:** builds one message. The first line is `New response to <form name>` in bold. If the form collects email addresses, the next line says who sent it. Then each answered question appears as `*Question:* answer`, in form order, with no colon added after a question that already ends in "?" or ":". Blank answers are skipped, answers with several picks are joined with commas, and each row of a grid question gets its own line as `*Question (Row):* answer`. A response with no answers stops the run and sends nothing.
4. **Slack:** finds the user from their Slack connection and sends them the message as a DM, ending with a link to all of the form's responses. Answers are escaped, so a respondent's text can't turn into a link or a mention.

## Ask the user

Each `REPLACE_…` value is set per person. Resolve names to IDs with the user's own connections; don't ask them to paste an ID you can look up.

| Setting           | Where                                                             | What goes there                                                                                    |
| ----------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `REPLACE_FORM_ID` | `config.ts`, `FORM_ID`; `triggers/new-form-response.ts`, `formId` | The Google Form to watch, looked up from the user's Google Forms connection. One answer fills both |

Also review the default with them: `BOT_NAME` in `config.ts` (`Google Forms`) is the name the DMs arrive under.

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `google-forms` (the trigger's connection, also used to read the questions) to the Google account that owns the form, and `slack` to the user's own Slack connection, since the DMs go to whoever that connection belongs to.
2. **Source:** publish `workflow.ts` and `config.ts`, with `REPLACE_FORM_ID` replaced by the user's answer. `triggers/new-form-response.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them, and set the trigger's `formId` from the trigger file. The trigger file names the app by its slug; for the trigger's `selected_api`, call `search_triggers` with that slug, find the row whose `key` is the trigger's `event`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** inspect the Slack `direct_message` action with the user's connection before the first test run, and fix any key in `workflow.ts` that doesn't match. Google Forms and Slack's user lookup are read through their APIs, so there's nothing else to inspect.

## Test it

Run it once as a draft test before publishing (`run_workflow_draft` in Zapier MCP). The message only ever goes to the user, so the test is safe. The trigger sends each answer as text keyed by question ID, with several picks already joined into one string. Read the form's question IDs first (the `get-form-questions` step's output, or the Google Forms API) and put real ones in place of these placeholders:

```json
{
  "responseId": "install-test",
  "respondentEmail": "you@example.com",
  "<first question ID>": "[install-test] An answer",
  "<second question ID>": "Option A, Option B"
}
```

Check that the run finished and that one DM arrived: `New response to <form name>` in bold, `From you@example.com`, the two questions under their titles (the second as `Option A, Option B`), and a See all responses link that opens the form's responses. If run-status tools aren't available, check the DM in Slack directly. Ask the user to delete the test DM, since the user deletes test data, not the agent. Then publish, and confirm the trigger is active.

## Notes

- The form is read on every run, so questions added or renamed after setup show up under their current titles.
- The From line appears only when the form collects email addresses.
- The DM shows every answer, including any contact details the form asks for.
- To extend it: send the DM only when an answer matches something (a "Yes" on an RSVP, a low score on a feedback form), save each response to a Google Sheet too, or post to a team channel instead of a DM.
