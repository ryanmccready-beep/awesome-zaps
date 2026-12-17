// The account this zap uses as "google-forms"; workflow.ts and triggers/ refer to it by that alias.
export default {
  app: "google-forms",
  description:
    "The Google account that owns the form. It watches for new responses and reads the form's question titles.",
};
