// The account this zap uses as "slack"; workflow.ts refers to it by that alias.
export default {
  app: "slack",
  description:
    "The user's own Slack connection. The zap finds the user from it and sends each response to them as a DM.",
};
