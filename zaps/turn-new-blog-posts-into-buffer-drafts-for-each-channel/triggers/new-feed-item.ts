export default {
  app: "rss",
  event: "new_feed",
  params: {
    // Ask the user for their blog's RSS feed URL: try /feed, /rss, or /blog/rss on their site. The URL must return RSS or Atom, not a web page.
    url: "REPLACE_BLOG_FEED_URL",
    trigger_style: "smart",
  },
};
