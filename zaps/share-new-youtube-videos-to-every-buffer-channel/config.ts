// This zap's settings. Each "REPLACE_…" value is set per person before deploying; its comment says how to get it.
// The other values are defaults you can change.

export const BUFFER_ORGANIZATION_ID = "REPLACE_BUFFER_ORGANIZATION_ID"; // Ask the user which Buffer organization holds their channels, then look up its ID with their Buffer connection. Many accounts have one organization named "My Organization".

export type BufferChannelTarget = {
  channelId: string;
  label: string;
};

// Ask the user which Buffer channels should get a post for each new video. Look up each channel's ID with their Buffer connection, and add one entry per channel (copy the object for each).
export const BUFFER_CHANNELS: BufferChannelTarget[] = [
  {
    channelId: "REPLACE_BUFFER_CHANNEL_ID",
    label: "REPLACE_BUFFER_CHANNEL_LABEL",
  },
];

// Buffer share method. "queue" adds to the channel queue; live YouTube-to-Buffer Zaps use Add to Queue.
export const BUFFER_SHARE_METHOD = "queue";

// Optional: how the brand sounds on social, in a sentence. Leave empty for a neutral professional tone.
export const BRAND_VOICE = "";
// Characters of each video's description the AI reads. Longer text is cut from the end.
export const MAX_DESCRIPTION_CHARS = 4000;
// AI by Zapier model tier. One short post per channel, so the standard tier is enough.
export const AI_MODEL_ID = "standard/auto";
// "0" uses Zapier-managed AI credentials.
export const AI_AUTHENTICATION_ID = "0";
