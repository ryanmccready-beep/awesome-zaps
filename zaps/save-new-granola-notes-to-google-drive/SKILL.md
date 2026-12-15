---
name: save-new-granola-notes-to-google-drive
description: Build a Zap on Zapier that checks your Granola notes every hour and saves each new one as a Markdown file with its summary and transcript in a Google Drive folder you choose, skipping notes you already backed up. Use when you want a private copy of Granola notes, including ones others shared with you, outside the app.
license: MIT
metadata:
  author: zapier
  summary: "Every hour, new Granola notes (yours and ones shared with you) are saved to your Google Drive folder as Markdown files with the summary and transcript."
  apps: "Granola, Google Drive, Schedule by Zapier"
  category: "Personal Productivity"
  job: "File management"
  keywords: "offline copy"
---

# Save new Granola notes to Google Drive

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/save-new-granola-notes-to-google-drive. Read the files there if this skill was installed on its own.

## What it does

1. **Trigger:** every hour at a quarter past, weekends included (`schedule`, `everyHour`).
2. **Granola** is read through its public API with the user's API key. The workflow lists the notes that changed in the last `WINDOW_MINUTES` (60) and were created in the last `LOOKBACK_HOURS` (48). It includes the user's own notes and notes others shared with them. Granola only returns a note once it has written the summary. When there's nothing new, the Zap stops there.
3. For each note, the workflow reads the summary, the user's own notes and the transcript, up to `MAX_TRANSCRIPT_CHARS` (120,000).
4. **Google Drive** searches the destination folder for a file with the same name (`google-drive`, `file_v2`). The name is `[granola] ` plus the meeting date, title and note ID. If one is already there, the note is skipped.
5. When no match is found, **Google Drive** creates a `.md` file (`google-drive`, `newtxtfile`) with the title, link, summary, the user's notes and the transcript.

## Ask the user

Each `REPLACE_…` value is set per person. Resolve names to IDs with the user's own connections; don't ask them to paste an ID you can look up.

| Setting                   | Where                            | What goes there                                                                                                                                                                                             |
| ------------------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `REPLACE_GRANOLA_API_KEY` | `GRANOLA_API_KEY` in `config.ts` | A personal API key from the Granola desktop app (Settings, Connectors, API keys) with the Personal notes scope. It needs Granola Business or Enterprise, and on Enterprise an admin can turn API access off |
| `REPLACE_DRIVE_FOLDER_ID` | `DRIVE_FOLDER_ID` in `config.ts` | The Google Drive folder that should hold the Markdown files. Look up its ID with their `google-drive` connection                                                                                            |

Ask the user to keep the key out of the chat if they can, for example by saving it to a file you read. Anyone who can read the workflow's source can read the key.

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `google-drive` to the user's Google Drive connection for the account that owns the folder. Granola is read with the API key in `config.ts`, so no Granola connection is bound; Zapier's Granola app connection doesn't work with Granola's public API.
2. **Source:** publish `workflow.ts`, `lib/markdown.ts` and `config.ts`, with the `REPLACE_` values set to the user's answers. `triggers/every-hour.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them. The trigger file names the app by its slug; for the trigger's `selected_api`, call `search_triggers` with that slug, find the row whose `key` is the trigger's `event`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** inspect the Google Drive `file_v2` and `newtxtfile` actions with the user's `google-drive` connection before the first test run, and fix any key in `workflow.ts` that doesn't match. Granola has no Zapier action to inspect.

Draft and workflow tools return the source files in their responses, key included. Don't repeat those responses in the chat.

## Test it

Run a draft test (`run_workflow_draft` in Zapier MCP) with `DRIVE_FOLDER_ID` set to a folder only you use for testing. Name any files the Zap creates `[install-test] …`. For the test only, raise `WINDOW_MINUTES` and `LOOKBACK_HOURS` so they reach back past the user's last recorded meeting (for example 300 and 168). The schedule trigger sends nothing the Zap reads, so any input works:

```json
{}
```

The run's output counts the notes it found and how many it saved. Zero notes means Granola has no summarized notes in that window. Open one new file in Drive and confirm the summary and transcript match the Granola note. Run the draft again without deleting the file and confirm the second run counts the note as a duplicate. Then set `WINDOW_MINUTES` back to 60 and `LOOKBACK_HOURS` back to 48 before publishing.

## Notes

- The public API lists notes you can open in Granola, including ones others shared with you. Notes in a shared Granola folder still need API access; a personal key reads what your account can see.
- Once a file exists, a later Granola edit does not replace it. Delete the Drive file if you want a fresh copy.
- When a workspace admin has turned off transcript access over Granola's API, the Markdown file has the summary and your notes only.
- A transcript longer than `MAX_TRANSCRIPT_CHARS` is cut from the end.
- To skip weekends, set `weekends` to `"no"` in `triggers/every-hour.ts`. If the interval changes, change `WINDOW_MINUTES` to match.
- If the key is ever exposed, revoke it in Granola and make a new one.
