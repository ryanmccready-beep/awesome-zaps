// What starts the zap: Fridays at 4:00 PM in the account's timezone ("4" is Friday). The summary covers the 7 days
// before each run, so keep it to one day a week. Ask the user when they'd like it.
export default {
  app: "schedule",
  event: "everyWeek",
  params: { dow: ["4"], hod: "4:00 PM" },
};
