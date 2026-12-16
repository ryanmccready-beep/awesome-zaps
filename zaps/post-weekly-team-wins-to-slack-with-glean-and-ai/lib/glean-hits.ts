const CREATED_RE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;

export type GleanHit = {
  title: string;
  url: string;
  author: string;
  source: string;
  created: string;
  snippet: string;
};

export function buildGleanQuery(
  memberNames: string,
  winKeywords: string,
): string {
  const names = memberNames
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
  if (names.length === 0) {
    throw new Error("TEAM_MEMBER_NAMES is empty");
  }
  const people = `(${names.join(" OR ")})`;
  const terms = winKeywords.trim() || "win";
  return `${people} ${terms}`;
}

export function parseCreatedDate(created: string): Date | null {
  const match = CREATED_RE.exec(created.trim());
  if (!match) return null;
  const month = Number(match[1]);
  const day = Number(match[2]);
  const year = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return new Date(year, month - 1, day);
}

export function hitsSince(
  hits: GleanHit[],
  weekStart: Date,
  now: Date,
): GleanHit[] {
  return hits.filter((hit) => {
    const created = parseCreatedDate(hit.created);
    if (!created) return true;
    return created >= weekStart && created <= now;
  });
}

export function flattenGleanSearchPayload(body: unknown): GleanHit[] {
  const rows = zodRows(body);
  return rows.map((row) => ({
    title: String(row.title ?? "").trim(),
    url: String(row.url ?? "").trim(),
    author: String(row.author ?? "").trim(),
    source: String(row.source ?? "").trim(),
    created: String(row.created ?? "").trim(),
    snippet: snippetText(row),
  }));
}

function snippetText(row: Record<string, unknown>): string {
  const snippets = row.snippets;
  if (!Array.isArray(snippets) || snippets.length === 0) return "";
  const first = snippets[0] as Record<string, unknown>;
  return String(first.text ?? first.snippet ?? "")
    .trim()
    .slice(0, 400);
}

function zodRows(body: unknown): Record<string, unknown>[] {
  if (!body || typeof body !== "object") return [];
  const outer = body as Record<string, unknown>;
  const envelope = outer.results;
  if (Array.isArray(envelope) && envelope.length > 0) {
    const first = envelope[0] as Record<string, unknown>;
    if (Array.isArray(first.results)) {
      return first.results as Record<string, unknown>[];
    }
  }
  if (Array.isArray(outer.results)) {
    return outer.results as Record<string, unknown>[];
  }
  return [];
}
