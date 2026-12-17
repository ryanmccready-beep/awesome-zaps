// This zap's settings. Each "REPLACE_…" value is set per person before building; its comment says how to get it.

export const STATUS_HEADER = "REPLACE_STATUS_HEADER"; // Ask the user which column header holds approval status, exactly as written in the sheet's first row.
export const POST_TEXT_HEADER = "REPLACE_POST_TEXT_HEADER"; // Ask the user which column header holds the post copy, exactly as written in the sheet's first row.
export const SCHEDULED_AT_HEADER = "REPLACE_SCHEDULED_AT_HEADER"; // Ask the user which column header holds the publish time, exactly as written in the sheet's first row.
export const CHANNEL_HEADER = "REPLACE_CHANNEL_HEADER"; // Ask the user which column header names the Buffer channel for each row, exactly as written in the sheet's first row.
export const ATTACHMENT_HEADER = "REPLACE_ATTACHMENT_HEADER"; // Optional. Ask the user which column header holds an image or media URL, exactly as written in the sheet's first row. Leave as REPLACE_ATTACHMENT_HEADER and leave the column blank on every row when unused.
export const TAGS_HEADER = "REPLACE_TAGS_HEADER"; // Optional. Ask the user which column header holds comma-separated Buffer tags, exactly as written in the sheet's first row. Leave as REPLACE_TAGS_HEADER when unused.

export const BUFFER_ORGANIZATION_ID = "REPLACE_BUFFER_ORGANIZATION_ID"; // Ask the user which Buffer organization owns the channels, then look up organizationId with their Buffer connection.

// Word or phrase in the status column that means the row is ready to schedule. Review with the user; common examples are "Approved" or "Ready".
export const APPROVED_VALUE = "Approved";
