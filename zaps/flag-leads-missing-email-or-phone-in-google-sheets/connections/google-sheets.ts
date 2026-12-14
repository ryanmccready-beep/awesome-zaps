// The account this zap uses as "google-sheets"; workflow.ts refers to it by that alias.
export default {
  app: "google-sheets",
  description:
    "The Google Sheets connection for the account that owns the leads sheet. It reads every lead row and edits the note column.",
};
