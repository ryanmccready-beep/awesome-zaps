# Draft the week's Instagram posts from a newsletter and queue them in Buffer

Each new newsletter issue becomes three Instagram captions in Buffer. Posts that pick up an image from the issue go to the queue; the rest stay as drafts until someone adds art.

**Apps:** RSS by Zapier, AI by Zapier, Buffer

## Install

Tell your agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/draft-instagram-posts-from-newsletter-to-buffer

## Files

- `workflow.ts`: reads the issue, drafts three captions with AI, adds each to Buffer
- `config.ts`: Buffer IDs, voice guide, and drafting settings
- `lib/feed-images.ts`: collects image URLs from issue HTML and validates AI picks
- `lib/post-step-suffix.ts`: stable Buffer step names per caption
- `connections/`: Buffer and AI by Zapier (`buffer`, `ai`)
- `triggers/new-newsletter-issue.ts`: RSS feed URL for the newsletter
