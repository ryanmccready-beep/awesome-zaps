// This zap's settings. Each "REPLACE_…" value is set per person before building; its comment says how to get it.

// Column settings take the trigger's column key (COL$A, COL$B, ...) or just the letter. List the trigger's dedupe_column choices with the user's Google Sheets connection: each choice's label is the header and its key is the column.
export const STATUS_COLUMN = "REPLACE_STATUS_COLUMN"; // Ask the user which column holds approval status, then set its column key.
export const POST_TEXT_COLUMN = "REPLACE_POST_TEXT_COLUMN"; // Ask the user which column holds the post copy, then set its column key.
export const SCHEDULED_AT_COLUMN = "REPLACE_SCHEDULED_AT_COLUMN"; // Ask the user which column holds the publish time, then set its column key.
export const SHEET_TIME_ZONE = "REPLACE_SHEET_TIME_ZONE"; // Ask the user which time zone the publish times are written in, as an IANA name such as America/Chicago. Times that carry their own offset are read as written.
export const CHANNEL_COLUMN = "REPLACE_CHANNEL_COLUMN"; // Ask the user which column names the Buffer channel for each row, then set its column key.
export const ATTACHMENT_COLUMN = "REPLACE_ATTACHMENT_COLUMN"; // Optional. Ask the user which column holds an image URL, then set its column key. Leave as REPLACE_ATTACHMENT_COLUMN and leave the column blank on every row when unused.
export const TAGS_COLUMN = "REPLACE_TAGS_COLUMN"; // Optional. Ask the user which column holds comma-separated Buffer tags, then set its column key. Leave as REPLACE_TAGS_COLUMN when unused.

export const BUFFER_ORGANIZATION_ID = "REPLACE_BUFFER_ORGANIZATION_ID"; // Ask the user which Buffer organization owns the channels, then look up organizationId with their Buffer connection.

// Word or phrase in the status column that means the row is ready to schedule. Review with the user; common examples are "Approved" or "Ready".
export const APPROVED_VALUE = "Approved";
