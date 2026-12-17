import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";

import {
  AI_AUTHENTICATION_ID,
  AI_MODEL_ID,
  FATHOM_TRIGGER_ON,
  MY_DOMAIN,
  RECENT_CALL_COUNT,
  SALES_USER_EMAIL,
} from "./config.ts";
import {
  callKey,
  callTitle,
  callUrl,
  externalAttendeeEmail,
  takeRecentCalls,
  transcriptText,
} from "./lib/fathom-call.ts";

const sdk = createZapierSdk();

const SUMMARY_INSTRUCTIONS = `# Role
You are a sales operations assistant who logs calls to a CRM.

# Task
Read the call transcript and write exactly one sentence that captures what the meeting was about and any clear next step. Plain text only. No quotes, bullets, or preamble.`;

const SUMMARY_OUTPUT_FIELDS = [
  { name: "Summary", type: "text", isRequired: true },
];

type Row = Record<string, unknown>;

function firstRow(result: { data: unknown[] }): Row {
  return (result.data[0] ?? {}) as Row;
}

function contactId(row: Row): string {
  const id = row.id ?? row.vid ?? row.hs_object_id;
  return id === undefined || id === null ? "" : String(id).trim();
}

const workflow = defineDurable(
  "log-recent-sales-calls-to-hubspot-contacts-with-ai",
  async (ctx) => {
    const owner = await ctx.step("find-hubspot-note-owner", async () =>
      sdk.runAction({
        appKey: "hubspot",
        actionType: "search",
        actionKey: "find_owner_by_email",
        connection: "hubspot",
        inputs: { owner_email: SALES_USER_EMAIL },
      }),
    );
    const ownerId = (owner.data[0] as { id?: string } | undefined)?.id;

    const polled = await ctx.step("poll-recent-fathom-transcripts", async () =>
      sdk.runAction({
        appKey: "fathom",
        actionType: "read",
        actionKey: "transcript",
        connection: "fathom",
        inputs: { trigger_on: FATHOM_TRIGGER_ON },
      }),
    );

    const calls = takeRecentCalls(polled.data, RECENT_CALL_COUNT);
    if (calls.length === 0) {
      return { skipped: true, reason: "no-calls", logged: [], unmatched: [] };
    }

    const logged: {
      callKey: string;
      contactId: string;
      email: string;
      engagementId: string | number | null;
    }[] = [];
    const unmatched: { callKey: string; email?: string; reason: string }[] = [];

    for (const call of calls) {
      const key = callKey(call);
      const email = externalAttendeeEmail(call, MY_DOMAIN);
      if (!email) {
        unmatched.push({ callKey: key, reason: "no-external-attendee" });
        continue;
      }

      const contactResult = await ctx.step(
        `find-hubspot-contact-${key}`,
        async () =>
          sdk.runAction({
            appKey: "hubspot",
            actionType: "search",
            actionKey: "contactSearch",
            connection: "hubspot",
            inputs: {
              first_search_property_name: "email",
              first_search_property_value: email,
              _zap_search_success_on_miss: true,
            },
          }),
      );
      const contact = firstRow(contactResult);
      const id = contactId(contact);
      if (!id) {
        unmatched.push({ callKey: key, email, reason: "no-hubspot-contact" });
        continue;
      }

      const transcript = transcriptText(call);
      const title = callTitle(call);
      const recordingUrl = callUrl(call);

      const summaryResult = await ctx.step(`summarize-call-${key}`, async () =>
        sdk.runAction({
          appKey: "ai",
          actionType: "write",
          actionKey: "get_completion",
          timeoutSeconds: 120,
          inputs: {
            model_id: AI_MODEL_ID,
            authentication_id: AI_AUTHENTICATION_ID,
            instructions: SUMMARY_INSTRUCTIONS,
            inputFields: {
              meeting_title: title,
              attendee_email: email,
              transcript,
            },
            includeWorkflowData: false,
            outputFields: SUMMARY_OUTPUT_FIELDS,
          },
        }),
      );
      const summary = String(
        (summaryResult.data[0] as Record<string, unknown>)?.Summary ?? "",
      ).trim();

      const noteLines = [
        `Sales call: ${title}`,
        summary || "Summary unavailable.",
      ];
      if (recordingUrl) noteLines.push(`Recording: ${recordingUrl}`);

      const engagement = await ctx.step(`log-hubspot-note-${key}`, async () =>
        sdk.runAction({
          appKey: "hubspot",
          actionType: "write",
          actionKey: "create_engagement",
          connection: "hubspot",
          inputs: {
            type: "NOTE",
            contactIds: [id],
            body: noteLines.join("\n"),
            haltIfAssociationsErrors: "false",
            ...(ownerId ? { ownerId } : {}),
          },
        }),
      );

      const engagementId =
        (
          engagement.data[0] as
            { engagement?: { id?: string | number } } | undefined
        )?.engagement?.id ?? null;

      logged.push({ callKey: key, contactId: id, email, engagementId });
    }

    return { logged, unmatched, callCount: calls.length };
  },
);

export default workflow;
