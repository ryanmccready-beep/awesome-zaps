// What starts the zap: a new response to the user's form.
export default {
  app: "google-forms",
  event: "new_form_response",
  connection: "google-forms",
  params: {
    formId: "REPLACE_FORM_ID", // Ask the user which Google Form to watch, then look up its ID with their Google Forms connection. The same value goes in config.ts.
  },
};
