import type { CategoryRoute } from "../config.ts";

export function fieldText(
  input: Record<string, unknown>,
  field: string,
): string {
  const value = input[field];
  if (value == null) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value).trim();
  }
  return "";
}

export function categoryNames(
  input: Record<string, unknown>,
  field: string,
): string[] {
  const value = input[field];
  if (value == null) return [];
  if (Array.isArray(value)) {
    return value
      .map((entry) => {
        if (typeof entry === "string") return entry.trim();
        if (entry && typeof entry === "object" && "name" in entry) {
          return String((entry as { name: unknown }).name).trim();
        }
        return String(entry).trim();
      })
      .filter(Boolean);
  }
  if (typeof value === "string") {
    return value
      .split(",")
      .map((name) => name.trim())
      .filter(Boolean);
  }
  const text = String(value).trim();
  return text ? [text] : [];
}

export function bufferPostText(
  title: string,
  excerpt: string,
  link: string,
): string {
  const headline = title || link;
  if (excerpt && link) return `${headline}\n\n${excerpt}\n\n${link}`;
  if (link) return `${headline}\n\n${link}`;
  return headline;
}

export function channelsForCategories(
  categories: string[],
  routes: CategoryRoute[],
): string[] {
  const wanted = new Set<string>();
  for (const category of categories) {
    const normalized = category.toLowerCase();
    for (const route of routes) {
      if (route.category.trim().toLowerCase() === normalized) {
        for (const channelId of route.channelIds) {
          if (channelId.trim()) wanted.add(channelId.trim());
        }
      }
    }
  }
  return [...wanted];
}
