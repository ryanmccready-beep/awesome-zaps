export default {
  app: "wordpress",
  event: "post",
  connection: "wordpress",
  params: {
    // Watch standard blog posts when they are published. Change only if the user's site uses another post type or status.
    post_type: "posts",
    post_status: "publish",
  },
};
