// This zap's settings. Each "REPLACE_…" value is set per person before deploying; its comment says how to get it.
// The other values are defaults you can change.

export const CODA_DOC_ID = "REPLACE_CODA_DOC_ID"; // Ask the user which Coda doc holds the registrants table, then look up its ID with their Coda connection (GET /docs?query=…).
export const CODA_TABLE = "REPLACE_CODA_TABLE"; // The registrants table's ID or exact name in that doc, looked up with their Coda connection (GET /docs/{docId}/tables).
export const SLACK_CHANNEL = "REPLACE_SLACK_CHANNEL_ID"; // Ask the user which Slack channel hears about new registrations, then look up its ID (C…) with their Slack connection.
export const EVENT_NAME = "REPLACE_EVENT_NAME"; // The event's name as the Slack alert should say it, for example "the Austin customer dinner".

// Which form answer goes to which Coda column. `form` is the field's label as the HubSpot trigger delivers it;
// `column` is the column's exact name in the Coda table. Ask the user to confirm both lists, and remove any
// field their form doesn't have.
export const FIELDS = [
  { form: "Email", column: "Email" },
  { form: "First Name", column: "First name" },
  { form: "Last Name", column: "Last name" },
  { form: "Company Name", column: "Company" },
  { form: "Job Title", column: "Job title" },
];
// The column a repeat registration is matched on. A second sign-up with the same email updates that row
// instead of adding a new one.
export const KEY_COLUMN = "Email";
// The columns joined into the person's name at the top of the Slack alert.
export const NAME_COLUMNS = ["First name", "Last name"];
// Name the alert is sent under.
export const BOT_NAME = "Registrations";
