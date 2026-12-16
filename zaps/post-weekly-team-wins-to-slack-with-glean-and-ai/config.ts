// This zap's settings. Each "REPLACE_…" value is set per person before deploying; its comment says how to get it.
// The other values are defaults you can change.

export const SLACK_CHANNEL = "REPLACE_SLACK_CHANNEL"; // Ask the user which channel gets the weekly wins recap, then look up its ID with their Slack connection. Their own member ID sends it as a DM to preview first.
export const TEAM_LABEL = "REPLACE_TEAM_LABEL"; // Ask the user what to call the team in the recap, such as "the design team" or "our PMM crew".
export const TEAM_MEMBER_NAMES = "REPLACE_TEAM_MEMBER_NAMES"; // Ask the user for the first names or full names of teammates to search for, comma-separated, such as "Alex, Jordan, Sam".

// Extra Glean terms after the teammate names, such as launch shipped milestone kudos.
export const WIN_KEYWORDS =
  "launch shipped milestone kudos win celebration delivered";
// Most Glean hits the zap reads before summarizing.
export const GLEAN_PAGE_SIZE = 25;
export const AI_MODEL_ID = "premium/auto";
export const AI_AUTHENTICATION_ID = "0";

export const RECAP_INSTRUCTIONS =
  "You write a Friday team wins recap for Slack from Glean search hits about the user's teammates. Credit people by name. Sound excited and proud without being cheesy. Use only facts in the data. Never invent launches, metrics, dates or names.\n\nLeave out anything personal, medical, financial, or critical of someone's performance. When a hit is only tangentially about someone, leave it out.\n\nFormat for Slack: *single asterisks* for bold section headers, \"• \" bullets, <url|label> links only when the URL is in the data. Under 2,400 characters:\n*:tada: [Team label] wins — week of [dates]*\nOne short excited opener.\n• Up to 10 bullets: *Name* — outcome in one line, with a link when you have one.\nEnd with one line inviting the channel to add wins the search missed.";
