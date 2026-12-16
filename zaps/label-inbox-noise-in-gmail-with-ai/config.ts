// This zap's settings. Each "REPLACE_…" value is set per person before deploying; its comment says how to get it.
// The other values are defaults you can change.

export const MY_DOMAIN = "REPLACE_MY_DOMAIN"; // Ask the user for the domain of their work email, like example.com. Email from that domain is never labeled, so a teammate's note stays in the inbox.

// Gmail label applied to low-value notification mail. The zap creates it on first use if it does not exist yet.
export const NOISE_LABEL = "Inbox Noise";
// AI model tier; "standard/auto" is enough for sorting by sender, subject and preview.
export const AI_MODEL_ID = "standard/auto";
// "0" uses Zapier-managed AI credentials.
export const AI_AUTHENTICATION_ID = "0";

// Classification prompt. It sees the sender, subject and a short body preview.
export const CLASSIFY_INSTRUCTIONS =
  'You label low-value notification email in someone\'s inbox so they can scan what matters.\n\nNoise is automated notification mail the person does not need to read in the moment: merge or pull request updates, meeting join links or "is waiting for you" alerts, monitoring or uptime digests, product feedback or survey roundup digests, calendar logistics that duplicate the invite, and similar system-generated notices.\n\nNever label these as noise: a message from a customer, coworker or partner asking for a decision or reply, anything that clearly needs a human response, receipts and billing the person chose to receive, and newsletters they signed up for on purpose.\n\nReturn noise only when you are confident. When unsure, return not noise.\n\nYou get from, subject and body preview as input fields.';
