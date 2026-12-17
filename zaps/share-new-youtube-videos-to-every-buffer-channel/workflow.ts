import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  AI_AUTHENTICATION_ID,
  AI_MODEL_ID,
  BRAND_VOICE,
  BUFFER_CHANNELS,
  BUFFER_ORGANIZATION_ID,
  BUFFER_SHARE_METHOD,
  MAX_DESCRIPTION_CHARS,
} from "./config.ts";

const sdk = createZapierSdk();

function channelInstructions(label: string): string {
  const voice = BRAND_VOICE
    ? `Voice: ${BRAND_VOICE}`
    : "Voice: professional and clear, not salesy.";
  return `Write one social post to announce a new YouTube video on ${label}. Use only the supplied title, description and link. ${voice}

Match length and style typical for ${label}. Examples (not rules): a short line with the link fits many short-form networks; a few sentences fit longer-form ones. Do not invent facts beyond the description. Include the link once in the post text.`;
}

// Buffer has no link field; the link rides in the post text.
const withLink = (post: string, link: string): string =>
  link && !post.includes(link) ? `${post}\n\n${link}` : post;

const InputSchema = z
  .object({
    id: z.string().nullable().optional(),
    title: z.string().nullable().optional(),
    description: z.string().nullable().optional(),
    play_url: z.string().nullable().optional(),
  })
  .loose();

const workflow = defineDurable(
  "share-new-youtube-videos-to-every-buffer-channel",
  async (ctx, rawInput) => {
    const input = InputSchema.parse(
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput,
    );
    const videoId = (input.id ?? "").trim();
    const title = (input.title ?? "").trim();
    const link =
      (input.play_url ?? "").trim() ||
      (videoId ? `https://www.youtube.com/watch?v=${videoId}` : "");
    const description = (input.description ?? "")
      .trim()
      .slice(0, MAX_DESCRIPTION_CHARS);
    if (!title && !link) {
      return { skipped: true, reason: "missing-title-and-link", videoId };
    }

    const stepKey = videoId || "video";
    const queued: Array<{
      channelId: string;
      label: string;
      bufferId: unknown;
    }> = [];

    for (const channel of BUFFER_CHANNELS) {
      const post = await ctx.step(
        `write-post-${stepKey}-${channel.channelId}`,
        async () => {
          const result = await sdk.runAction({
            appKey: "ai",
            actionType: "write",
            actionKey: "get_completion",
            inputs: {
              model_id: AI_MODEL_ID,
              authentication_id: AI_AUTHENTICATION_ID,
              instructions: channelInstructions(channel.label),
              inputFields: {
                title,
                description,
                link,
                channel: channel.label,
              },
              includeWorkflowData: false,
              outputFields: [{ name: "post", type: "text", isRequired: true }],
            },
          });
          const output = (result.data[0] ?? {}) as Record<string, unknown>;
          return String(output.post ?? "").trim();
        },
      );

      const saved = await ctx.step(
        `add-to-queue-${stepKey}-${channel.channelId}`,
        async () =>
          sdk.runAction({
            appKey: "buffer",
            actionType: "write",
            actionKey: "update",
            connection: "buffer",
            inputs: {
              organizationId: BUFFER_ORGANIZATION_ID,
              channelId: channel.channelId,
              method: BUFFER_SHARE_METHOD,
              text: withLink(post, link),
              attachment: "no",
            },
          }),
      );

      queued.push({
        channelId: channel.channelId,
        label: channel.label,
        bufferId: saved.data[0] ?? null,
      });
    }

    return { videoId, title, link, queued };
  },
);

export default workflow;
