export default {
  app: "youtube",
  event: "video_channel",
  connection: "youtube",
  params: {
    // Ask which YouTube channel to watch, then look up its ID with their YouTube connection. Use the form Buffer and live Zaps expect, for example channel/UCsample-channel-id.
    channel: "REPLACE_YOUTUBE_CHANNEL",
  },
};
