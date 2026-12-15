// The account this zap uses as "slack"; workflow.ts refers to it by that alias.
export default {
  app: "slack",
  description:
    "The user's own Slack connection. It searches their messages, reads the threads under them, and posts each nudge as them.",
};
