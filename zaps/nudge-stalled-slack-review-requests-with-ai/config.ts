// This zap's settings. None needs filling in per person: the zap finds the user's Slack ID from their connection.
// These are defaults you can change.

// Slack search modifiers added to the search for the user's messages. Empty watches every channel they post in; set
// it to something like "in:#design-reviews" to watch one channel.
export const SEARCH_IN = "";
// How far back a review request counts, in days. Older requests are left alone.
export const LOOKBACK_DAYS = 7;
// How long a thread must be quiet, in hours, before it can be nudged. A day gives reviewers a working day to answer.
export const QUIET_HOURS = 24;
// Most pages the search reads, at 100 messages a page.
export const SEARCH_PAGES = 5;
// Words that mark a message as a possible review request. Only messages with one of them go to the AI, which keeps
// it to one AI call per likely request. Add the words your team uses.
export const REVIEW_WORDS = [
  "review",
  "feedback",
  "look",
  "thoughts",
  "approve",
  "approval",
  "sign off",
  "sign-off",
  "eyes",
  "edits",
  "comments",
  "proof",
];
// AI by Zapier model tier. It reads one thread and its dates, so the standard tier is enough.
export const AI_MODEL_ID = "standard/auto";
// "0" uses Zapier-managed AI credentials.
export const AI_AUTHENTICATION_ID = "0";

// The prompt for each thread. The request, the replies with their dates, and today's date are added to it.
export const NUDGE_INSTRUCTIONS =
  "You help the user follow up on review requests they posted in Slack. You get their message, every reply under it with who sent it and when, and the current date and time.\n\nFirst decide whether the message asks someone to review, approve or give feedback on something, like a draft, doc, design or file. If it doesn't, set is_review_request to No.\n\nThen pick the state of the review:\n- Done: a reviewer approved it, gave their feedback, or said it's fine to go ahead.\n- Not due yet: there's a deadline, an ETA from a reviewer (\"I'll look tomorrow\") or an agreed date, and it hasn't passed.\n- Waiting on you: the last reply asks the user a question or for something, so the next move is theirs.\n- Stalled: nobody has answered, or a promised time or deadline has passed with no review.\n\nWhen the state is Stalled, write nudge: one or two short, friendly sentences from the user to the reviewers, in the thread. Name what's waiting and any deadline or ETA from the thread, and make it easy to answer (a quick yes, a time, or who else should look). Match how urgent the thread is. Don't guilt anyone, don't greet or tag anyone by name, and don't say you're a bot or an automation. No em dashes, en dashes or double hyphens. Otherwise leave nudge empty.";
