// This zap's settings. Each "REPLACE_…" value is set per person before deploying; its comment says how to get it.
// The other values are defaults you can change.

export const BUFFER_ORGANIZATION_ID = "REPLACE_BUFFER_ORGANIZATION_ID"; // Ask the user which Buffer organization holds their channels, then look up its ID with their Buffer connection. Many accounts have one organization named "My Organization".

// Ask the user for the field names on their WordPress New Post trigger after sampling one published post on their site (the names differ by WordPress setup).
export const POST_ID_FIELD = "REPLACE_POST_ID_FIELD"; // Usually `id`. The workflow journals each Buffer step with this value.
export const POST_TITLE_FIELD = "REPLACE_POST_TITLE_FIELD"; // Usually `post_title` or `title`.
export const POST_LINK_FIELD = "REPLACE_POST_LINK_FIELD"; // Usually `post_url` or `link`.
export const POST_EXCERPT_FIELD = "REPLACE_POST_EXCERPT_FIELD"; // Usually `post_excerpt` or `excerpt`. Used when the excerpt is not empty.
export const POST_CATEGORY_FIELD = "REPLACE_POST_CATEGORY_FIELD"; // Usually `categories` or `taxonomies_category`. Holds one category or a list.
export const POST_FEATURED_IMAGE_FIELD = "REPLACE_POST_FEATURED_IMAGE_FIELD"; // Usually `featured_image` or a similar URL field. Leave mapped even when many posts have no image.

// Per WordPress category (its name, slug or ID, whichever the sample post's category field carries), the Buffer channel IDs that should get the post. Add one entry per category; copy the object for each extra category and channel.
export type CategoryRoute = {
  category: string;
  channelIds: string[];
};

export const CATEGORY_ROUTES: CategoryRoute[] = [
  {
    category: "REPLACE_WORDPRESS_CATEGORY_NAME",
    channelIds: ["REPLACE_BUFFER_CHANNEL_ID"],
  },
];

// How each post is shared in Buffer. `queue` matches the most common live WordPress-to-Buffer Zaps.
export const BUFFER_SHARE_METHOD = "queue";
