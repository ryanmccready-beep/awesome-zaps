import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  AI_AUTHENTICATION_ID,
  AI_MODEL_ID,
  BUFFER_CHANNEL_ID,
  BUFFER_ORGANIZATION_ID,
  DRAFT_INSTRUCTIONS,
  INSTAGRAM_POST_TYPE,
  MAX_ISSUE_CHARS,
  POST_COUNT,
  VOICE_GUIDE,
} from "./config.ts";
import {
  extractImageUrls,
  feedImageFields,
  pickAllowedImage,
} from "./lib/feed-images.ts";
import { postStepSuffix } from "./lib/post-step-suffix.ts";

const sdk = createZapierSdk();

const InputSchema = z
  .object({
    title: z.string().nullable().optional(),
    link: z.string().nullable().optional(),
    description: z.string().nullable().optional(),
    summary: z.string().nullable().optional(),
    content: z.string().nullable().optional(),
    enclosure_url: z.string().nullable().optional(),
  })
  .loose();

// AI by Zapier returns null, not an empty string, for an optional output it leaves blank.
const PostSchema = z.object({
  caption: z.string(),
  image_url: z
    .string()
    .nullish()
    .transform((value) => value ?? ""),
  image_alttext: z
    .string()
    .nullish()
    .transform((value) => value ?? ""),
});

const PostsResultSchema = z.object({
  result: z.object({ items: z.array(PostSchema) }),
});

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

function imageCandidates(input: z.infer<typeof InputSchema>): string[] {
  const html = input.content || input.description || input.summary || "";
  return [...new Set([...feedImageFields(input), ...extractImageUrls(html)])];
}

const workflow = defineDurable(
  "draft-instagram-posts-from-newsletter-to-buffer",
  async (ctx, rawInput) => {
    const input = InputSchema.parse(
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput,
    );
    const title = (input.title ?? "").trim();
    const link = (input.link ?? "").trim();
    const issueText = plainText(
      input.content || input.description || input.summary || "",
    ).slice(0, MAX_ISSUE_CHARS);
    if (!title && !issueText) {
      return { skipped: true, reason: "empty-issue" };
    }

    const candidates = imageCandidates(input);

    const drafted = await ctx.step("draft-instagram-posts", async () => {
      const result = await sdk.runAction({
        appKey: "ai",
        actionType: "write",
        actionKey: "get_completion",
        inputs: {
          model_id: AI_MODEL_ID,
          authentication_id: AI_AUTHENTICATION_ID,
          instructions: `${DRAFT_INSTRUCTIONS}\n\n# Voice guide\n${VOICE_GUIDE}`,
          inputFields: {
            title,
            link,
            issue_text: issueText,
            image_candidates: candidates.join("\n"),
          },
          includeWorkflowData: false,
          isOutputArray: true,
          outputFields: [
            {
              name: "caption",
              type: "text",
              isRequired: true,
              description:
                "Instagram caption, with the issue link at the end when useful",
            },
            {
              name: "image_url",
              type: "text",
              isRequired: false,
              description: "One URL from image_candidates, or empty",
            },
            {
              name: "image_alttext",
              type: "text",
              isRequired: false,
              description: "Alt text when image_url is set",
            },
          ],
        },
      });
      return PostsResultSchema.parse(
        result.data[0] ?? { result: { items: [] } },
      ).result.items;
    });

    const posts = drafted.slice(0, POST_COUNT);
    if (posts.length === 0) {
      throw new Error("AI by Zapier returned no Instagram posts");
    }

    const queued: { caption: string; method: string; hadImage: boolean }[] = [];
    for (const [index, post] of posts.entries()) {
      const caption = post.caption.trim();
      if (!caption) continue;

      const image = pickAllowedImage(post.image_url, candidates);
      const hasImage = Boolean(image);
      const method = hasImage ? "queue" : "draft";
      const alt = hasImage ? (post.image_alttext ?? "").trim() : "";

      await ctx.step(
        `queue-in-buffer-${postStepSuffix(caption, index)}`,
        async () =>
          sdk.runAction({
            appKey: "buffer",
            actionType: "write",
            actionKey: "update",
            connection: "buffer",
            inputs: hasImage
              ? {
                  organizationId: BUFFER_ORGANIZATION_ID,
                  channelId: BUFFER_CHANNEL_ID,
                  method,
                  text: caption,
                  attachment: "image",
                  image,
                  image_alttext: alt || caption.slice(0, 120),
                  ig_post_type: INSTAGRAM_POST_TYPE,
                }
              : {
                  organizationId: BUFFER_ORGANIZATION_ID,
                  channelId: BUFFER_CHANNEL_ID,
                  method,
                  text: caption,
                  attachment: "no",
                  ig_post_type: INSTAGRAM_POST_TYPE,
                },
          }),
      );
      queued.push({ caption, method, hadImage: hasImage });
    }

    if (queued.length === 0) {
      throw new Error("Every drafted post had an empty caption");
    }

    return {
      issue: title || link || "newsletter-issue",
      drafted: posts.length,
      queued: queued.length,
      posts: queued,
    };
  },
);

export default workflow;
