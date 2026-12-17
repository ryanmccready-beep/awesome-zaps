// This zap's settings. Each "REPLACE_…" value is set per person before deploying; its comment says how to get it.
// The other values are defaults you can change.

export const BUFFER_ORGANIZATION_ID = "REPLACE_BUFFER_ORGANIZATION_ID"; // Ask the user to pick their Buffer organization when they connect Buffer, then paste its ID from the Add to Queue step in the Zapier editor.
export const BUFFER_CHANNEL_ID = "REPLACE_BUFFER_CHANNEL_ID"; // Ask the user which Buffer channel is their Instagram account, then paste that channel's ID from the same Add to Queue step.

export const VOICE_GUIDE = "REPLACE_VOICE_GUIDE"; // Ask the user how their Instagram posts should sound, with two or three past captions they like pasted in.

// Instagram feed posts with an image; the installing agent should confirm the option matches their channel in Buffer.
export const INSTAGRAM_POST_TYPE = "post";
// How many Instagram posts to draft from each new newsletter issue.
export const POST_COUNT = 3;
// Characters of the issue text the AI reads; longer issues are cut from the end.
export const MAX_ISSUE_CHARS = 12000;
export const AI_MODEL_ID = "standard/auto";
export const AI_AUTHENTICATION_ID = "0";

export const DRAFT_INSTRUCTIONS = `You turn one new newsletter issue into exactly ${POST_COUNT} distinct Instagram feed posts. You get the issue title, link, plain-text body, and a list of image URLs that appear in the issue HTML.

Write for Instagram: short lines, one idea per post, no hashtag strings unless the voice guide asks for them. Open on something a reader would stop for, not "New issue" or "In this newsletter". Use only facts from the issue. Put the issue link at the end of the caption when a link helps; Buffer has no separate link field.

Pick image_url only from image_candidates. Choose a different image for each post when possible. Leave image_url empty when no candidate fits that post. Write image_alttext whenever image_url is set.

Return exactly ${POST_COUNT} posts with different angles (for example a takeaway, a story, and a question). Do not invent images, quotes, or numbers.`;
