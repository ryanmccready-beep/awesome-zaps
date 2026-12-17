import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  BUFFER_ORGANIZATION_ID,
  BUFFER_SHARE_METHOD,
  CATEGORY_ROUTES,
  POST_CATEGORY_FIELD,
  POST_EXCERPT_FIELD,
  POST_FEATURED_IMAGE_FIELD,
  POST_ID_FIELD,
  POST_LINK_FIELD,
  POST_TITLE_FIELD,
} from "./config.ts";
import {
  bufferPostText,
  categoryNames,
  channelsForCategories,
  fieldText,
} from "./lib/route-post.ts";

const sdk = createZapierSdk();

const InputSchema = z.record(z.string(), z.unknown());

const workflow = defineDurable(
  "send-wordpress-posts-to-buffer-by-category",
  async (ctx, rawInput) => {
    const input = InputSchema.parse(
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput,
    );

    const postId = fieldText(input, POST_ID_FIELD) || "post";
    const title = fieldText(input, POST_TITLE_FIELD);
    const link = fieldText(input, POST_LINK_FIELD);
    const excerpt = fieldText(input, POST_EXCERPT_FIELD);
    const imageUrl = fieldText(input, POST_FEATURED_IMAGE_FIELD);
    const categories = categoryNames(input, POST_CATEGORY_FIELD);

    if (!title && !link) {
      return { skipped: true, reason: "missing-title-and-link", postId };
    }

    const channelIds = channelsForCategories(categories, CATEGORY_ROUTES);
    if (channelIds.length === 0) {
      return {
        skipped: true,
        reason: "no-mapped-category",
        postId,
        categories,
      };
    }

    const text = bufferPostText(title, excerpt, link);
    const queued: Array<{ channelId: string; bufferId: unknown }> = [];

    for (const channelId of channelIds) {
      const result = await ctx.step(
        `add-to-queue-${postId}-${channelId}`,
        async () =>
          sdk.runAction({
            appKey: "buffer",
            actionType: "write",
            actionKey: "update",
            connection: "buffer",
            inputs: {
              organizationId: BUFFER_ORGANIZATION_ID,
              channelId,
              method: BUFFER_SHARE_METHOD,
              text,
              ...(imageUrl
                ? {
                    attachment: "image",
                    image: imageUrl,
                    image_alttext: title || link,
                  }
                : { attachment: "no" }),
            },
          }),
      );
      queued.push({ channelId, bufferId: result.data[0] ?? null });
    }

    return { postId, title, link, categories, queued };
  },
);

export default workflow;
