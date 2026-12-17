// This zap's settings. Each "REPLACE_…" value is set per person before deploying; its comment says how to get it.
// The other values are defaults you can change.

export const FATHOM_TRIGGER_ON = "REPLACE_FATHOM_TRIGGER_ON"; // Sample the user's Fathom New Transcript trigger with get_trigger_field_choices on `trigger_on`, then use the choice that matches the meetings they sell on.

// How many recent calls to log on each manual run.
export const RECENT_CALL_COUNT = 5;

export const MY_DOMAIN = "REPLACE_MY_DOMAIN"; // Ask the user for their company's email domain (the part after @), used to pick the external attendee on each call.

export const SALES_USER_EMAIL = "REPLACE_SALES_USER_EMAIL"; // Ask the user which HubSpot user's email should own logged notes; look up their owner ID with HubSpot find_owner_by_email.

// AI model tier; "premium/auto" lets AI by Zapier pick an available model.
export const AI_MODEL_ID = "premium/auto";
// "0" uses Zapier-managed AI credentials.
export const AI_AUTHENTICATION_ID = "0";
