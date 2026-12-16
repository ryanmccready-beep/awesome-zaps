import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  AI_AUTHENTICATION_ID,
  AI_MODEL_ID,
  CLASSIFY_INSTRUCTIONS,
  MY_DOMAIN,
  NOISE_LABEL,
} from "./config.ts";

const sdk = createZapierSdk();

const GMAIL = "https://gmail.googleapis.com/gmail/v1/users/me";

const InputSchema = z
  .object({
    id: z.string().nullable().optional(),
    message_id: z.string().nullable().optional(),
    from: z
      .object({
        name: z.string().nullable().optional(),
        email: z.string().nullable().optional(),
      })
      .loose()
      .nullable()
      .optional(),
    subject: z.string().nullable().optional(),
    body_plain: z.string().nullable().optional(),
    snippet: z.string().nullable().optional(),
  })
  .loose();

const LabelsSchema = z
  .object({
    labels: z
      .array(z.object({ id: z.string(), name: z.string() }).loose())
      .default([]),
  })
  .loose();

const LabelSchema = z.object({ id: z.string() }).loose();

async function gmail(path: string, body?: unknown): Promise<unknown> {
  const response = await sdk.fetch(`${GMAIL}${path}`, {
    connection: "gmail",
    ...(body === undefined
      ? {}
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
  });
  if (!response.ok) {
    throw new Error(`Gmail returned ${response.status} for ${path}`);
  }
  return response.json();
}

function senderDomain(from?: { email?: string | null } | null): string {
  const email = from?.email?.trim().toLowerCase() ?? "";
  const at = email.lastIndexOf("@");
  return at === -1 ? "" : email.slice(at + 1);
}

function previewText(
  bodyPlain: string | null | undefined,
  snippet: string | null | undefined,
): string {
  const body = (bodyPlain ?? "").trim();
  if (body) return body.slice(0, 500);
  return (snippet ?? "").trim();
}

const workflow = defineDurable(
  "label-inbox-noise-in-gmail-with-ai",
  async (ctx, rawInput) => {
    const input = InputSchema.parse(
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput,
    );

    const messageId = input.message_id ?? input.id ?? null;
    if (!messageId) {
      return { skipped: true, reason: "no-message-id" };
    }

    const domain = senderDomain(input.from);
    if (domain && domain === MY_DOMAIN.toLowerCase()) {
      return { skipped: true, reason: "from-work-domain", messageId };
    }

    const fromLine =
      [input.from?.name, input.from?.email].filter(Boolean).join(" ") ||
      "unknown sender";
    const subject = input.subject ?? "(no subject)";
    const preview = previewText(input.body_plain, input.snippet);
    if (!preview) {
      return { skipped: true, reason: "empty-preview", messageId };
    }

    const classification = await ctx.step("classify-email", async () => {
      const result = await sdk.runAction({
        appKey: "ai",
        actionType: "write",
        actionKey: "get_completion",
        inputs: {
          model_id: AI_MODEL_ID,
          authentication_id: AI_AUTHENTICATION_ID,
          instructions: CLASSIFY_INSTRUCTIONS,
          inputFields: {
            from: fromLine,
            subject,
            preview,
          },
          includeWorkflowData: false,
          outputFields: [
            {
              name: "is_noise",
              description:
                'Return exactly "yes" if the email is low-value notification noise, otherwise "no".',
              type: "text",
              isRequired: true,
            },
          ],
        },
        timeoutSeconds: 120,
      });
      const output = result.data[0] as { is_noise?: string } | undefined;
      return (output?.is_noise ?? "").trim().toLowerCase() === "yes";
    });

    if (!classification) {
      return { labeled: false, messageId, reason: "not-noise" };
    }

    const labelId = await ctx.step("find-or-create-label", async () => {
      const { labels } = LabelsSchema.parse(await gmail("/labels"));
      const existing = labels.find((label) => label.name === NOISE_LABEL);
      if (existing) return existing.id;
      return LabelSchema.parse(
        await gmail("/labels", {
          name: NOISE_LABEL,
          labelListVisibility: "labelShow",
          messageListVisibility: "show",
        }),
      ).id;
    });

    await ctx.step(`label-${messageId}`, async () =>
      sdk.runAction({
        appKey: "gmail",
        actionType: "write",
        actionKey: "add_label",
        connection: "gmail",
        inputs: {
          message_id: messageId,
          new_label_ids: [labelId],
        },
      }),
    );

    return { labeled: true, messageId, label: NOISE_LABEL };
  },
);

export default workflow;
