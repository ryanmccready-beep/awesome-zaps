# Send WordPress posts to Buffer by category

Each new WordPress post is queued in Buffer only on the channels you tie to its category, with the article link and featured image when the post has one.

**Apps:** WordPress, Buffer

## Install

Build me a Zap that sends each new WordPress post to the Buffer channels I've picked for its category. Read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/send-wordpress-posts-to-buffer-by-category

## Files

| File                       | Role                                                                             |
| -------------------------- | -------------------------------------------------------------------------------- |
| `workflow.ts`              | Maps each post's categories to Buffer channels and queues the post on each match |
| `config.ts`                | Buffer organization, category-to-channel routes, and WordPress field names       |
| `lib/route-post.ts`        | Parses categories and formats the text Buffer receives                           |
| `triggers/post.ts`         | WordPress New Post trigger (`post`, published posts)                             |
| `connections/wordpress.ts` | WordPress connection alias                                                       |
| `connections/buffer.ts`    | Buffer connection alias                                                          |
| `SKILL.md`                 | Full build and test steps for an agent                                           |
