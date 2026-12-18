import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  APPROVED_VALUE,
  ATTACHMENT_COLUMN,
  BUFFER_ORGANIZATION_ID,
  CHANNEL_COLUMN,
  POST_TEXT_COLUMN,
  SCHEDULED_AT_COLUMN,
  STATUS_COLUMN,
  TAGS_COLUMN,
} from "./config.ts";

const sdk = createZapierSdk();

// Map each channel label in the sheet to Buffer's channelId. Add one entry per channel the calendar uses.
const CHANNEL_IDS: Record<string, string> = {
  ["REPLACE_CHANNEL_LABEL"]: "REPLACE_BUFFER_CHANNEL_ID", // Ask the user which label appears in the channel column for this Buffer profile, then look up channelId with their Buffer connection.
};

const InputSchema = z.object({}).loose();

// The Sheets trigger sends each cell under its column key (COL$A, COL$B, ...), not under its header.
function cell(input: Record<string, unknown>, column: string): string {
  const key = /^[A-Z]{1,3}$/i.test(column)
    ? `COL$${column.toUpperCase()}`
    : column;
  return String(input[key] ?? "").trim();
}

function scheduledAtIso(raw: string): string | null {
  if (!raw) return null;
  const ms = Date.parse(raw);
  if (Number.isNaN(ms)) return null;
  return new Date(ms).toISOString();
}

function tagList(raw: string, column: string): string[] {
  if (column.startsWith("REPLACE_") || !raw) return [];
  return raw
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

const workflow = defineDurable(
  "schedule-approved-buffer-posts-from-google-sheets",
  async (ctx, rawInput) => {
    const input = InputSchema.parse(
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput,
    );
    const values = input as Record<string, unknown>;
    const rowKey = String(values.row ?? values.id ?? "row");

    const status = cell(values, STATUS_COLUMN);
    if (status !== APPROVED_VALUE) {
      return {
        skipped: true,
        reason: "status-not-approved",
        status: status || null,
        row: rowKey,
      };
    }

    const text = cell(values, POST_TEXT_COLUMN);
    if (!text) {
      return { skipped: true, reason: "no-post-text", row: rowKey };
    }

    // A durable workflow may only read the clock inside a step.
    const { scheduledAt, past } = await ctx.step(
      `check-scheduled-time-${rowKey}`,
      async () => {
        const iso = scheduledAtIso(cell(values, SCHEDULED_AT_COLUMN));
        return {
          scheduledAt: iso,
          past: iso ? Date.parse(iso) < Date.now() : false,
        };
      },
    );
    if (!scheduledAt) {
      return { skipped: true, reason: "bad-scheduled-time", row: rowKey };
    }
    if (past) {
      return { skipped: true, reason: "scheduled-time-past", row: rowKey };
    }

    const channelLabel = cell(values, CHANNEL_COLUMN);
    const channelId = CHANNEL_IDS[channelLabel];
    if (!channelId || channelId.startsWith("REPLACE_")) {
      return {
        skipped: true,
        reason: "unknown-channel",
        channel: channelLabel || null,
        row: rowKey,
      };
    }

    const imageUrl = ATTACHMENT_COLUMN.startsWith("REPLACE_")
      ? ""
      : cell(values, ATTACHMENT_COLUMN);
    const tags = tagList(cell(values, TAGS_COLUMN), TAGS_COLUMN);

    const queued = await ctx.step(
      `add-scheduled-post-to-buffer-${rowKey}`,
      async () =>
        sdk.runAction({
          appKey: "buffer",
          actionType: "write",
          actionKey: "update",
          connection: "buffer",
          inputs: {
            organizationId: BUFFER_ORGANIZATION_ID,
            channelId,
            method: "schedule",
            text,
            scheduled_at: scheduledAt,
            ...(imageUrl
              ? { attachment: "image", image: imageUrl }
              : { attachment: "no" }),
            ...(tags.length > 0 ? { tags } : {}),
          },
        }),
    );

    return {
      scheduled: true,
      row: rowKey,
      channel: channelLabel,
      scheduledAt,
      result: queued.data?.[0] ?? null,
    };
  },
);

export default workflow;
