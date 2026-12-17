import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  AI_AUTHENTICATION_ID,
  AI_MODEL_ID,
  BRAND_VOICE,
  BUFFER_CHANNELS,
  BUFFER_ORGANIZATION_ID,
  MAX_ITEM_CHARS,
} from "./config.ts";

const sdk = createZapierSdk();

function channelInstructions(label: string): string {
  const voice = BRAND_VOICE
    ? `Voice: ${BRAND_VOICE}`
    : "Voice: professional and clear, not salesy.";
  return `Write one social post to promote a new blog article on ${label}. Use only the supplied title, summary and link. ${voice}

Match length and style typical for ${label}. Examples (not rules): a short line with the link fits many short-form networks; a few sentences fit longer-form ones. Do not invent facts beyond the summary. Include the link once in the post text.`;
}

// Buffer has no link field; the link rides in the post text.
const withLink = (post: string, link: string): string =>
  link && !post.includes(link) ? `${post}\n\n${link}` : post;

// The new item as the RSS trigger delivers it. Feeds differ in which text field they fill.
const InputSchema = z
  .object({
    title: z.string().nullable().optional(),
    link: z.string().nullable().optional(),
    description: z.string().nullable().optional(),
    summary: z.string().nullable().optional(),
    content: z.string().nullable().optional(),
  })
  .loose();

function plainText(html: string): string {
  return html
    .replace(/<(style|script)[\s\S]*?<\/\1>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

const workflow = defineDurable(
  "turn-new-blog-posts-into-buffer-drafts-for-each-channel",
  async (ctx, rawInput) => {
    const input = InputSchema.parse(
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput,
    );
    const title = (input.title ?? "").trim();
    const link = (input.link ?? "").trim();
    const summary = plainText(
      input.content || input.description || input.summary || "",
    ).slice(0, MAX_ITEM_CHARS);
    if (!title && !summary) {
      return { skipped: true, reason: "empty-item" };
    }

    const drafts: Array<{
      channelId: string;
      label: string;
      bufferId: unknown;
    }> = [];

    for (const channel of BUFFER_CHANNELS) {
      const post = await ctx.step(
        `write-post-${channel.channelId}`,
        async () => {
          const result = await sdk.runAction({
            appKey: "ai",
            actionType: "write",
            actionKey: "get_completion",
            inputs: {
              model_id: AI_MODEL_ID,
              authentication_id: AI_AUTHENTICATION_ID,
              instructions: channelInstructions(channel.label),
              inputFields: { title, summary, link, channel: channel.label },
              includeWorkflowData: false,
              outputFields: [{ name: "post", type: "text", isRequired: true }],
            },
          });
          const output = (result.data[0] ?? {}) as Record<string, unknown>;
          return String(output.post ?? "").trim();
        },
      );

      const saved = await ctx.step(
        `save-buffer-draft-${channel.channelId}`,
        async () =>
          sdk.runAction({
            appKey: "buffer",
            actionType: "write",
            actionKey: "update",
            connection: "buffer",
            inputs: {
              organizationId: BUFFER_ORGANIZATION_ID,
              channelId: channel.channelId,
              method: "draft",
              text: withLink(post, link),
              attachment: "no",
            },
          }),
      );

      drafts.push({
        channelId: channel.channelId,
        label: channel.label,
        bufferId: saved.data[0] ?? null,
      });
    }

    return { title, link, drafts };
  },
);

export default workflow;
