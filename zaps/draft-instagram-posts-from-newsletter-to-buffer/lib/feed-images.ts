// Image URLs the AI may attach must come from this list, not invented links.
export function extractImageUrls(html: string): string[] {
  const urls = new Set<string>();
  for (const match of html.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)) {
    const url = match[1]?.trim();
    if (url?.startsWith("http")) urls.add(url);
  }
  return [...urls];
}

// Feeds carry the issue image in the raw item, as an enclosure, media:content or thumbnail. Live zaps read it both
// flattened (raw__enclosure__@url) and nested (raw.enclosure["@url"]), so check both.
const RAW_IMAGE_PARTS = ["enclosure", "content", "thumbnail"] as const;

export function feedImageFields(input: Record<string, unknown>): string[] {
  const raw =
    input.raw && typeof input.raw === "object"
      ? (input.raw as Record<string, unknown>)
      : {};
  const urls: unknown[] = [input.enclosure_url];
  for (const part of RAW_IMAGE_PARTS) {
    urls.push(input[`raw__${part}__@url`]);
    const nested = raw[part];
    const items = Array.isArray(nested) ? nested : [nested];
    for (const item of items) {
      if (item && typeof item === "object")
        urls.push((item as Record<string, unknown>)["@url"]);
    }
  }
  return urls
    .map((url) => (typeof url === "string" ? url.trim() : ""))
    .filter(
      (url) =>
        url.startsWith("http") && !/\.(mp3|m4a|mp4|mov|wav)(\?|$)/i.test(url),
    );
}

export function pickAllowedImage(
  url: string | undefined | null,
  allowed: string[],
): string {
  const trimmed = (url ?? "").trim();
  if (!trimmed) return "";
  return allowed.includes(trimmed) ? trimmed : "";
}
