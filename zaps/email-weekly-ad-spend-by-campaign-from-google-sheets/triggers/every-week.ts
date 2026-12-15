// What starts the zap: Mondays ("0") at 8:00 AM, so the summary covers the Monday-to-Sunday week that just ended.
// Ask the user when they review spend and set dow and hod to match.
export default {
  app: "schedule",
  event: "everyWeek",
  params: {
    dow: ["0"],
    hod: "8:00 AM",
    timezone_override: "REPLACE_TIMEZONE", // Ask the user which time zone their spend dates are in, then use its name from this trigger's list, like "America/New_York". Also set in config.ts.
  },
};
