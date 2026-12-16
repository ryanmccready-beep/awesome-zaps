// Defaults you can change. The zap finds your Slack user ID from your connection.

// How far back to look for mentions and DMs you have not answered.
export const LOOKBACK_DAYS = 7;
// Most pages each Slack search reads, at 100 messages a page.
export const SEARCH_PAGES = 15;
// Most open loops listed in the DM.
export const MAX_ITEMS = 25;
// Name the message arrives under when sent as a bot DM.
export const BOT_NAME = "Waiting list";
// When set to a channel ID (C…), the list posts there instead of a DM. Leave empty for a DM to you.
export const LIST_TO_CHANNEL_ID = "";
// Matches triggers/every-day.ts timezone_override; used for "today" and the OOO check.
export const SCHEDULE_TIMEZONE = "America/Los_Angeles";
