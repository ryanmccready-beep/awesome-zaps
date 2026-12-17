---
name: add-facebook-leads-to-hubspot-and-mailchimp
description: Build a Zap on Zapier that adds every new Facebook Lead Ads submission to HubSpot as a contact and to a Mailchimp audience as a subscriber, so sales and marketing follow up from one form fill. Use when paid social generates leads and the team tracks them in a CRM and email list.
license: MIT
metadata:
  author: zapier
  summary: "Each new Facebook lead form submission creates or updates a HubSpot contact and adds or updates a Mailchimp subscriber, so CRM and email marketing stay in sync without manual copy-paste."
  apps: "Facebook Lead Ads, HubSpot, Mailchimp"
  category: "Marketing"
  job: "Lead management"
  keywords: "Meta, remarketing, geotargeting, lookalike, nurture"
---

# Add Facebook leads to HubSpot and Mailchimp

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/add-facebook-leads-to-hubspot-and-mailchimp. Read the files there if this skill was installed on its own.

## What it does

1. **Trigger:** a new lead from a Facebook Lead Ads form (`facebook-lead-ads`, `lead`), for one Page and optionally one form.
2. **HubSpot** creates or updates a contact (`hubspot`, `upsert_contact`) matched on email, with first name, last name, phone, lifecycle stage and optional lead status.
3. **Mailchimp** adds or updates a subscriber (`mailchimp`, `memberCreate`) on the chosen audience, with subscribed status and optional tags.

Leads without an email address are skipped, because HubSpot and Mailchimp both require one.

## Ask the user

Each `REPLACE_…` value is set per person. Resolve names to IDs with the user's own connections; don't ask them to paste an ID you can look up.

| Setting               | Where it lives     | What goes there                                                                                                                               |
| --------------------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `FACEBOOK_PAGE`       | `triggers/lead.ts` | The Facebook Page that owns the lead form. Ask which Page, then look up its ID with the user's Facebook Lead Ads connection.                  |
| `FACEBOOK_FORM`       | `triggers/lead.ts` | The lead form to watch. Ask which form, then look up its ID. If they want every form on the Page, remove the `form` param instead.            |
| `MAILCHIMP_LIST_ID`   | `config.ts`        | The Mailchimp audience for Facebook leads. Ask which audience, then look up its list ID with the user's Mailchimp connection.                 |
| `HUBSPOT_LEAD_STATUS` | `config.ts`        | HubSpot lead status for new contacts (for example `NEW`). Pick a value their portal allows on `upsert_contact`, or leave `REPLACE_…` to skip. |
| `MAILCHIMP_TAGS`      | `config.ts`        | Optional Mailchimp tags, comma-separated (for example `facebook-lead`). Leave `REPLACE_…` to skip tags.                                       |

Also ask whether lifecycle stage `lead` in `config.ts` fits their pipeline. Change `HUBSPOT_LIFECYCLE_STAGE` if they use another default for paid social leads.

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `facebook-lead-ads` (the Facebook account that owns the lead form's Page, used by the trigger), `hubspot` (the CRM portal) and `mailchimp` (the audience account) to the user's connections.
2. **Source:** publish `workflow.ts`, `config.ts` and `lib/lead-fields.ts`, with each `REPLACE_…` replaced by the user's answer. `triggers/lead.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them, with the trigger's `page` and `form` set to the user's answers. The trigger file names the app by its slug; for the trigger's `selected_api`, call `search_triggers` with that slug, find the row whose `key` is the trigger's `event`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** sample the Facebook Lead Ads trigger on the user's connection before the first test run. Map the email, name and phone fields the form actually sends into `lib/lead-fields.ts` if they differ from the keys in `workflow.ts` (standard fields are often uppercase, such as `EMAIL` and `FULL_NAME`). Inspect `upsert_contact` and `memberCreate` on the user's connections and fix any HubSpot property keys that don't match their portal.

## Test it

Run this sample as a draft test run (`run_workflow_draft` in Zapier MCP) before publishing, pointed at a HubSpot sandbox or test portal and a Mailchimp audience meant for tests:

```json
{
  "id": "lead-2001",
  "created_time": "2026-12-01T14:00:00+0000",
  "FULL_NAME": "[install-test] Jordan Example",
  "EMAIL": "jordan.example@example.com",
  "PHONE_NUMBER": "+15550100200"
}
```

Confirm HubSpot has the contact on that email address and the subscriber is on the Mailchimp audience you chose. If run-status tools aren't available, check both apps directly. Ask the user to delete the test contact and subscriber; the agent doesn't delete them.

Then publish and confirm the trigger is active.

## Notes

- Facebook forms can ask custom questions. This Zap maps common email, name and phone keys only; extend `lib/lead-fields.ts` and the HubSpot `upsert_contact` inputs for extra answers.
- `upsert_contact` updates an existing HubSpot contact with the same email instead of creating a duplicate. Mailchimp uses `update_existing` for the same reason.
- This Zap stores personal data in HubSpot and Mailchimp. Use a test portal and audience for draft runs, and restrict production access to people who should see leads.
