import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  BOT_NAME,
  CODA_DOC_ID,
  CODA_TABLE,
  EVENT_NAME,
  FIELDS,
  KEY_COLUMN,
  NAME_COLUMNS,
  SLACK_CHANNEL,
} from "./config.ts";

const sdk = createZapierSdk();

// One HubSpot form submission. The trigger delivers each answer under the field's label, so every key is optional.
const InputSchema = z
  .object({ id: z.union([z.string(), z.number()]).nullable().optional() })
  .loose();

type Rec = Record<string, unknown>;
const str = (v: unknown) =>
  typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "";

// Labels can differ in case or spacing between forms, so match them loosely.
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
function answer(input: Rec, label: string): string {
  const key = Object.keys(input).find((k) => norm(k) === norm(label));
  return key ? str(input[key]) : "";
}

const workflow = defineDurable(
  "add-hubspot-form-registrations-to-coda-and-alert-slack",
  async (ctx, rawInput) => {
    const input = InputSchema.parse(
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput,
    ) as Rec;

    const cells = FIELDS.map((f) => ({
      column: f.column,
      value: answer(input, f.form),
    })).filter((c) => c.value);
    const byColumn = Object.fromEntries(cells.map((c) => [c.column, c.value]));

    if (!byColumn[KEY_COLUMN]) {
      return { skipped: true, reason: "no-key-value", keyColumn: KEY_COLUMN };
    }

    await ctx.step("add-to-coda", async () => {
      const url = `https://coda.io/apis/v1/docs/${encodeURIComponent(CODA_DOC_ID)}/tables/${encodeURIComponent(CODA_TABLE)}/rows`;
      const response = await sdk.fetch(url, {
        method: "POST",
        connection: "coda",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: [{ cells }], keyColumns: [KEY_COLUMN] }),
      });
      if (!response.ok) {
        throw new Error(
          `Coda returned ${response.status}: ${(await response.text()).slice(0, 300)}`,
        );
      }
      const body = (await response.json()) as Rec;
      return { requestId: str(body.requestId) };
    });

    const name =
      NAME_COLUMNS.map((c) => byColumn[c])
        .filter(Boolean)
        .join(" ") || byColumn[KEY_COLUMN];
    const details = cells
      .filter((c) => !NAME_COLUMNS.includes(c.column))
      .map((c) => `${c.column}: ${c.value}`);

    await ctx.step("post-alert", async () =>
      sdk.runAction({
        appKey: "slack",
        actionType: "write",
        actionKey: "channel_message",
        connection: "slack",
        inputs: {
          channel: SLACK_CHANNEL,
          text: [
            `*New registration for ${EVENT_NAME}: ${name}*`,
            ...details,
            `Registrants: https://coda.io/d/_d${CODA_DOC_ID}`,
          ].join("\n"),
          as_bot: "yes",
          username: BOT_NAME,
          unfurl: "no",
          add_edit_link: "no",
        },
      }),
    );

    return { added: true, submissionId: str(input.id), name };
  },
);

export default workflow;
