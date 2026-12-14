// This zap's settings. Each "REPLACE_…" value is set per person before deploying; its comment says how to get it.
// The other values are defaults you can change.

export const SPREADSHEET_ID = "REPLACE_SPREADSHEET_ID"; // Ask the user which Google Sheet their form sends its responses to (Google Forms, Responses tab, Link to Sheets), then look up its ID (the long ID in the sheet's URL) with their Google Sheets connection.
export const WORKSHEET_ID = "REPLACE_WORKSHEET_ID"; // Look up from SPREADSHEET_ID: the worksheet ID of the tab the form writes to (named "Form Responses 1" unless renamed), with the user's Google Sheets connection.
export const SUMMARY_EMAIL = "REPLACE_SUMMARY_EMAIL"; // Ask the user which address gets the Friday summary. Use their own Gmail address unless they name another.
export const TIMEZONE = "REPLACE_TIMEZONE"; // Look up from SPREADSHEET_ID: the spreadsheet's time zone (`properties.timeZone` from Google Sheets' Get Spreadsheet by ID), like "America/Chicago". Form timestamps are written in it.
export const TIMESTAMP_DATE_ORDER = "REPLACE_TIMESTAMP_DATE_ORDER"; // Look up from SPREADSHEET_ID: "MDY" if the Timestamp column shows the month first (the en_US locale), "DMY" if it shows the day first. Read a cell whose day is above 12 to be sure.

// Column the form writes each submission time to; Google Forms always uses column A.
export const TIMESTAMP_COLUMN = "COL$A";
// Columns read from the responses tab. Widen it for a form with more than 25 questions.
export const READ_RANGE = "A:Z";
// Start of the email's subject line; the zap adds the week's response count after it.
export const SUBJECT = "Weekly form summary";
