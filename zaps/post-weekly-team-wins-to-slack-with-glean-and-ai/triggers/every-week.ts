export default {
  app: "schedule",
  event: "everyWeek",
  // Fridays ("4"; Monday is "0") at 9:00 AM Eastern. Ask the user when their recap should post and set timezone_override if needed.
  params: {
    dow: ["4"],
    hod: "9:00 AM",
    timezone_override: "America/New_York",
  },
};
