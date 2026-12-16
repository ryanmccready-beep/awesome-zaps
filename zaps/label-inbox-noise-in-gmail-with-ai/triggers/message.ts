// What starts the zap: a new email in the inbox.
export default {
  app: "gmail",
  event: "message",
  connection: "gmail",
  params: {
    // Ask the user which mailbox to watch (the inbox is the usual choice), then look up its ID with their Gmail connection.
    label_ids: "REPLACE_INBOX_LABEL_ID",
  },
};
