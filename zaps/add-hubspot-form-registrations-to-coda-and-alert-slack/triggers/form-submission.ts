// What starts the zap: each new submission of the event's HubSpot registration form.
export default {
  app: "hubspot",
  event: "form_submission_resthook_v3",
  connection: "hubspot",
  params: {
    // Ask the user which HubSpot form people register with, then look up its ID with their HubSpot connection.
    form_guid: "REPLACE_HUBSPOT_FORM_GUID",
  },
};
