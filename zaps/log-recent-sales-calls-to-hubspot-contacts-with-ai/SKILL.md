---
name: log-recent-sales-calls-to-hubspot-contacts-with-ai
description: Build a Zap on Zapier that, on demand, reads your last few Fathom call transcripts, matches each call to a HubSpot contact by attendee email, writes a one-line AI summary, and logs it as a note on that contact. Use when a sales team records calls in Fathom and wants recent conversations reflected on the right CRM contacts without copying notes by hand.
license: MIT
metadata:
  author: zapier
  summary: "On demand, your latest Fathom sales calls get a one-line AI summary logged as a HubSpot note on the matching contact."
  apps: "Fathom, HubSpot, AI by Zapier"
  category: "Sales"
  job: "Sales operations"
  keywords: "CRM, call logging"
---

# Log recent sales calls to HubSpot contacts with AI

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/log-recent-sales-calls-to-hubspot-contacts-with-ai. Read the files there if this skill was installed on its own.

## What it does

1. **Start:** no trigger. The Zap runs on demand when you start it by hand or call it from another Zap.
2. **Fathom** polls recent **New Transcript** events using your `trigger_on` setting and keeps the newest distinct calls (five by default).
3. **Workflow** picks the first external attendee email on each call (everyone whose address is not on your company domain).
4. **HubSpot** finds a contact with that email. Calls with no external attendee, or with no matching contact, show up in the run result and do not get a note.
5. **AI by Zapier** writes one plain sentence summarizing the call from the transcript.
6. **HubSpot** creates a note on the contact with the title, summary and Fathom link when one is present. Notes use the HubSpot owner looked up from your sales user's email.

The Zap never creates contacts. Unmatched calls stay in the `unmatched` list for you to handle manually.

## Ask the user

Each `REPLACE_…` value is set per person. Resolve names to IDs with the user's own connections; don't ask them to paste an ID you can look up.

| Setting             | Where       | What goes there                                                                                       |
| ------------------- | ----------- | ----------------------------------------------------------------------------------------------------- |
| `FATHOM_TRIGGER_ON` | `config.ts` | The `trigger_on` choice from the Fathom New Transcript trigger for the meetings they want logged      |
| `MY_DOMAIN`         | `config.ts` | Their company's email domain (for example `acme.com`), used to tell internal attendees from prospects |
| `SALES_USER_EMAIL`  | `config.ts` | The email of the HubSpot user who should own the logged notes                                         |

`RECENT_CALL_COUNT` in `config.ts` defaults to `5`. Change it if they want more or fewer calls per run.

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `fathom` to the user's Fathom connection and `hubspot` to their HubSpot connection. `ai` uses AI by Zapier.
2. **Source:** publish `workflow.ts`, `config.ts` and `lib/fathom-call.ts`, with each `REPLACE_…` replaced by the user's answers. `connections/` is a setting, not code: set the workflow's connection bindings from it. This zap has no `triggers/` folder, so it has no trigger and is published as on-demand.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** before the first test run, sample the Fathom New Transcript trigger with the user's Fathom connection (`get_trigger_fields` and `get_trigger_field_choices` on `trigger_on`), inspect HubSpot `contactSearch`, `find_owner_by_email`, and `create_engagement`, and read one transcript record so keys in `lib/fathom-call.ts` match. Fix any key in `workflow.ts` or the helpers that does not match.

## Test it

Run the workflow once with no input after at least one recent Fathom transcript exists for a call with an external attendee who already has a HubSpot contact.

Example expectations:

- `logged` lists each call that received a note, with the contact email and engagement id.
- `unmatched` lists calls skipped because no external attendee was found or no contact matched.
- In HubSpot, open the contact and confirm a new note shows the one-line summary and link.

If run-status tools are not available, read the note back in HubSpot on the test contact and treat that as the test. Delete test notes from HubSpot when you are done.

## Notes

- To react when each new transcript arrives instead of batching on demand, add a Fathom New Transcript trigger and change `workflow.ts` to process one call from the trigger payload per run.
- To attach notes to open deals, add a HubSpot deal search and pass `dealIds` into `create_engagement`.
- Fathom field names vary by account. After sampling the trigger, extend `lib/fathom-call.ts` if attendee or transcript keys differ from what the helpers already read.
