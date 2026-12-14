// What starts the zap: every weekday at 8:00 AM in the account's timezone, so the notes are current before the day's
// follow-ups. Ask the user when they work their leads.
export default {
  app: "schedule",
  event: "everyDay",
  params: { hod: "8:00 AM", weekends: "no" },
};
