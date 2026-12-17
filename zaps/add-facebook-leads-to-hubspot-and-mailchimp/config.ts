// This zap's settings. Each "REPLACE_…" value is set per person before deploying; its comment says how to get it.
// The other values are defaults you can change.

export const MAILCHIMP_LIST_ID = "REPLACE_MAILCHIMP_LIST_ID"; // Ask the user which Mailchimp audience gets Facebook leads, then look up its list ID with their Mailchimp connection.
export const HUBSPOT_LEAD_STATUS = "REPLACE_HUBSPOT_LEAD_STATUS"; // Ask the user which HubSpot lead status new Facebook leads should get, then pick a value their portal allows on upsert_contact (for example NEW). Leave REPLACE to skip setting hs_lead_status.

// New paid-social leads are usually still in the lead lifecycle stage.
export const HUBSPOT_LIFECYCLE_STAGE = "lead";

// Subscribed and updatable so repeat form fills refresh the same address instead of erroring.
export const MAILCHIMP_MEMBER_STATUS = "subscribed";
export const MAILCHIMP_UPDATE_EXISTING = "yes";

export const MAILCHIMP_TAGS = "REPLACE_MAILCHIMP_TAGS"; // Ask the user whether to tag Mailchimp subscribers from this form (for example facebook-lead). Enter one or more tags separated by commas, or leave REPLACE to skip tags.
