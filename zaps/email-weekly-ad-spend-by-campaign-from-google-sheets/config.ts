// This zap's settings. Each "REPLACE_…" value is set per person before deploying; its comment says how to get it.
// The other values are defaults you can change.

export const SPREADSHEET_ID = "REPLACE_SPREADSHEET_ID"; // Ask the user which Google Sheet holds their daily ad spend and their weekly budgets, then look up its ID with their Google Sheets connection.
export const SPEND_WORKSHEET_ID = "REPLACE_SPEND_WORKSHEET_ID"; // Look up from SPREADSHEET_ID: the ID of the tab with one row per campaign per day ("0" is the first tab), from the worksheet list in their Google Sheets connection.
export const BUDGET_WORKSHEET_ID = "REPLACE_BUDGET_WORKSHEET_ID"; // Look up from SPREADSHEET_ID: the ID of the tab with one row per campaign and its weekly budget.
export const REPORT_EMAIL = "REPLACE_REPORT_EMAIL"; // Ask the user which address gets the weekly summary, their own unless they say otherwise. Several addresses go comma-separated.
export const TIMEZONE = "REPLACE_TIMEZONE"; // Ask the user which time zone their spend dates are in, then use its name from the Schedule trigger's list, like "America/New_York". Also set in triggers/every-week.ts.

// Columns on the spend tab, by letter. Row 1 is the header and is skipped. Match these to the user's header row.
export const SPEND_DATE_COLUMN = "A";
export const SPEND_CAMPAIGN_COLUMN = "B";
export const SPEND_AMOUNT_COLUMN = "C";
// Columns on the budget tab, by letter. The campaign names must match the spend tab's.
export const BUDGET_CAMPAIGN_COLUMN = "A";
export const BUDGET_AMOUNT_COLUMN = "B";
// Currency code the spend and budgets are in. It only formats the amounts in the email.
export const CURRENCY = "USD";
