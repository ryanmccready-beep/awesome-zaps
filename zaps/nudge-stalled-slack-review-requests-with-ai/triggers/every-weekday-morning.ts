// What starts the zap: once each weekday morning, so nudges land when people start work. Ask the user when their team
// starts its day and set hod and the timezone to match.
export default {
  app: "schedule",
  event: "everyDay",
  params: {
    hod: "9:30 AM",
    weekends: "no",
    timezone_override: "America/New_York",
  },
};
