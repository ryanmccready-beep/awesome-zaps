// Weekday mornings at 6:30 AM Pacific. Ask the user when they skim Slack and set hod,
// weekends, and timezone_override to match.
export default {
  app: "schedule",
  event: "everyDay",
  params: {
    hod: "6:30 AM",
    weekends: "no",
    timezone_override: "America/Los_Angeles",
  },
};
