// Mondays at 9:00 AM in the account timezone. Ask the user when they want the weekly list and set dow and hod to match.
export default {
  app: "schedule",
  event: "everyWeek",
  params: { dow: ["0"], hod: "9:00 AM" },
};
