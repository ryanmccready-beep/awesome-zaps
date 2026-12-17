// This zap's settings. Each "REPLACE_…" value is set per person before deploying; its comment says how to get it.

export const HUBSPOT_PORTAL_ID = "REPLACE_HUBSPOT_PORTAL_ID"; // Ask the user for their HubSpot account ID (the number in app.hubspot.com URLs), or look it up from their HubSpot connection.
export const NOTIFICATION_TARGET = "REPLACE_NOTIFICATION_TARGET"; // Ask whether the weekly list should go to Slack or email. Use `slack` or `email`.
export const SLACK_CHANNEL = "REPLACE_SLACK_CHANNEL"; // When NOTIFICATION_TARGET is `slack`, ask which channel gets the list, then look up its ID with their Slack connection.
export const EMAIL_TO = "REPLACE_EMAIL_TO"; // When NOTIFICATION_TARGET is `email`, ask which address receives the list.

export const ACTIVITY_PROPERTY = "REPLACE_ACTIVITY_PROPERTY"; // Ask which HubSpot deal property tracks last activity (often `notes_last_contacted` or `hs_last_sales_activity_timestamp`). Look up internal names in their HubSpot deal properties.
