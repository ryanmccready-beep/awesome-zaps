// Image URLs the AI may attach must come from this list, not invented links.
export function extractImageUrls(html: string): string[] {
  const urls = new Set<string>();
  for (const match of html.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)) {
    const url = match[1]?.trim();
    if (url?.startsWith("http")) urls.add(url);
  }
  return [...urls];
}

export function pickAllowedImage(
  url: string | undefined | null,
  allowed: string[],
): string {
  const trimmed = (url ?? "").trim();
  if (!trimmed) return "";
  return allowed.includes(trimmed) ? trimmed : "";
}
