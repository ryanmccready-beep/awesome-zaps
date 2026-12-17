# Schedule approved Buffer posts from a Google Sheets calendar

When a content calendar row's status shows approved, this Zap schedules that row's copy in Buffer for the row's publish time and channel.

**Apps:** Google Sheets, Buffer

## Install

Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/schedule-approved-buffer-posts-from-google-sheets

## Files

| File                                  | Role                                                                 |
| ------------------------------------- | -------------------------------------------------------------------- |
| `workflow.ts`                         | Approves rows in code, maps channels, calls Buffer Schedule Post     |
| `config.ts`                           | Sheet header names, approved status label and Buffer organization ID |
| `triggers/updated-row-notify-hook.ts` | Watches the calendar spreadsheet and status column                   |
| `connections/google-sheets.ts`        | Calendar spreadsheet account                                         |
| `connections/buffer.ts`               | Publishing account                                                   |
