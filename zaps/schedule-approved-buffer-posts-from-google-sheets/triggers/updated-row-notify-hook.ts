// What starts the zap: a row is added or changed in the content calendar worksheet.
export default {
  app: "google-sheets",
  event: "updated_row_notify_hook",
  connection: "google-sheets",
  params: {
    // Ask the user which spreadsheet holds the content calendar, then look up its ID with their Google Sheets connection.
    spreadsheet: "REPLACE_SPREADSHEET_ID",
    // Ask the user which tab holds the calendar, then pick its ID with the same connection. Worksheets must have column headers. The first tab is "0".
    worksheet: "REPLACE_WORKSHEET_ID",
    // Only fire on edits to the approval status column; new rows always fire. The column key (COL$A style) from this field's choices, the same column as STATUS_COLUMN in config.ts.
    dedupe_column: "REPLACE_STATUS_COLUMN",
  },
};
