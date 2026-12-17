import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  APPROVED_VALUE,
  ATTACHMENT_HEADER,
  BUFFER_ORGANIZATION_ID,
  CHANNEL_HEADER,
  POST_TEXT_HEADER,
  SCHEDULED_AT_HEADER,
  STATUS_HEADER,
  TAGS_HEADER,
} from "./config.ts";

const sdk = createZapierSdk();

// Map each channel label in the sheet to Buffer's channelId. Add one entry per channel the calendar uses.
const CHANNEL_IDS: Record<string, string> = {
  ["REPLACE_CHANNEL_LABEL"]: "REPLACE_BUFFER_CHANNEL_ID", // Ask the user which label appears in the channel column for this Buffer profile, then look up channelId with their Buffer connection.
};

// scheduling_type is required when method is schedule; confirm allowed values with inspect_zapier_actions on the user's Buffer connection.
const SCHEDULING_TYPE = "custom";

const InputSchema = z.object({}).loose();

function cell(input: Record<string, unknown>, key: string): string {
  return String(input[key] ?? "").trim();
}

function scheduledAtIso(raw: string): string | null {
  if (!raw) return null;
  const ms = Date.parse(raw);
  if (Number.isNaN(ms)) return null;
  return new Date(ms).toISOString();
}

function tagList(raw: string, header: string): string[] {
  if (header.startsWith("REPLACE_") || !raw) return [];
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

    const status = cell(values, STATUS_HEADER);
    if (status !== APPROVED_VALUE) {
      return {
        skipped: true,
        reason: "status-not-approved",
        status: status || null,
        row: rowKey,
      };
    }

    const text = cell(values, POST_TEXT_HEADER);
    if (!text) {
      return { skipped: true, reason: "no-post-text", row: rowKey };
    }

    const scheduledAt = scheduledAtIso(cell(values, SCHEDULED_AT_HEADER));
    if (!scheduledAt) {
      return { skipped: true, reason: "bad-scheduled-time", row: rowKey };
    }
    if (Date.parse(scheduledAt) < Date.now()) {
      return { skipped: true, reason: "scheduled-time-past", row: rowKey };
    }

    const channelLabel = cell(values, CHANNEL_HEADER);
    const channelId = CHANNEL_IDS[channelLabel];
    if (!channelId || channelId.startsWith("REPLACE_")) {
      return {
        skipped: true,
        reason: "unknown-channel",
        channel: channelLabel || null,
        row: rowKey,
      };
    }

    const attachment = ATTACHMENT_HEADER.startsWith("REPLACE_")
      ? ""
      : cell(values, ATTACHMENT_HEADER);
    const tags = tagList(cell(values, TAGS_HEADER), TAGS_HEADER);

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
            scheduling_type: SCHEDULING_TYPE,
            scheduled_at: scheduledAt,
            ...(attachment ? { attachment } : {}),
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
