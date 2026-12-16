// This zap's settings. Each "REPLACE_…" value is set per person before deploying; its comment says how to get it.

export const SLACK_CHANNEL = "REPLACE_SLACK_CHANNEL"; // Ask the user which channel gets merge requests ready for review, then look up its ID (the long one starting with C) with their Slack connection. The Slack app must be in that channel.
export const REQUIRED_LABELS = "REPLACE_REQUIRED_LABELS"; // Ask the user which GitLab labels must all be present before a merge request is posted (comma-separated, for example "needs-review,team-platform"). Labels must match GitLab exactly.

export const SLACK_BOT_NAME = "MR review queue"; // Shown as the bot username on each post.
export const SLACK_BOT_ICON = ":gitlab-merge-request:"; // Emoji the bot uses on each post.
