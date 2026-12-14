// This zap's settings. Each "REPLACE_…" value is set per person before deploying; its comment says how to get it.
// The other values are defaults you can change.

export const SPREADSHEET_ID = "REPLACE_SPREADSHEET_ID"; // Ask the user which Google Sheet holds their leads, then look up its ID (the long ID in the sheet's URL) with their Google Sheets connection.
export const WORKSHEET_ID = "REPLACE_WORKSHEET_ID"; // Ask the user which tab holds the leads, then look up its worksheet ID with their Google Sheets connection. The first tab is usually "0".

// Columns the zap reads, from the leads tab (COL$A = column A). Must reach the note column.
export const READ_RANGE = "A:Z";
// Column with each lead's name. Rows with no name, email or phone are skipped as spacers.
export const NAME_COLUMN = "COL$A";
// Column with each lead's email address.
export const EMAIL_COLUMN = "COL$B";
// Column with each lead's phone number.
export const PHONE_COLUMN = "COL$C";
// Column the follow-up notes go in, such as an empty "Follow-up note" column the user adds next to the lead data.
export const NOTE_COLUMN = "COL$E";
