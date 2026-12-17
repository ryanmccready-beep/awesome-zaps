// What starts the zap: a new item in the newsletter's RSS feed. Ask the user for the feed URL (most newsletters
// publish one) and replace REPLACE_NEWSLETTER_RSS_URL.
export default {
  app: "rss",
  event: "multi_feed",
  params: {
    urls: ["REPLACE_NEWSLETTER_RSS_URL"], // Ask the user for their newsletter's public RSS or Atom URL, then paste it here and in the trigger when you build.
    trigger_style: "smart",
  },
};
