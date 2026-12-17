// Pure helpers for reading Fathom transcript trigger records and picking external attendees.

const EMAIL_RE = /[^\s@]+@[^\s@]+\.[^\s@]+/i;

type Row = Record<string, unknown>;

const INVITEE_KEYS = [
  "invitees",
  "calendar_invitees",
  "participants",
  "attendees",
  "guests",
];

const TITLE_KEYS = ["title", "meeting_title", "name", "subject"];
const URL_KEYS = ["share_url", "url", "recording_url", "fathom_url", "link"];
const ID_KEYS = ["id", "recording_id", "meeting_id", "call_id"];
const DATE_KEYS = [
  "created_at",
  "scheduled_start_time",
  "start_time",
  "recorded_at",
  "date",
];
const TRANSCRIPT_KEYS = [
  "transcript",
  "transcript_text",
  "plain_transcript",
  "transcript_plain",
  "full_transcript",
];

function asRows(value: unknown): Row[] {
  if (Array.isArray(value)) {
    return value.filter((item) => item && typeof item === "object") as Row[];
  }
  if (value && typeof value === "object") return [value as Row];
  return [];
}

function text(value: unknown): string {
  return value === undefined || value === null ? "" : String(value).trim();
}

function pickField(row: Row, keys: string[]): string {
  for (const key of keys) {
    const value = text(row[key]);
    if (value) return value;
  }
  return "";
}

function domainOf(email: string): string {
  const at = email.lastIndexOf("@");
  return at < 0 ? "" : email.slice(at + 1).toLowerCase();
}

function emailsIn(value: unknown, out: Set<string>): void {
  if (typeof value === "string") {
    const match = EMAIL_RE.exec(value);
    if (match) out.add(match[0].toLowerCase());
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) emailsIn(item, out);
    return;
  }
  if (value && typeof value === "object") {
    const row = value as Row;
    for (const key of ["email", "emailAddress", "email_address", "address"]) {
      const email = text(row[key]);
      if (email && EMAIL_RE.test(email)) {
        out.add(email.toLowerCase());
      }
    }
    for (const child of Object.values(row)) emailsIn(child, out);
  }
}

function millis(value: string): number {
  if (!value) return 0;
  if (/^\d+$/.test(value)) {
    const n = Number(value);
    return n < 1_000_000_000_000 ? n * 1000 : n;
  }
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function callKey(row: Row): string {
  const id = pickField(row, ID_KEYS);
  if (id) return id;
  const title = pickField(row, TITLE_KEYS);
  const when = pickField(row, DATE_KEYS);
  return `${title || "call"}-${when || "unknown"}`;
}

export function callStartedAt(row: Row): number {
  return millis(pickField(row, DATE_KEYS));
}

export function callTitle(row: Row): string {
  return pickField(row, TITLE_KEYS) || "Sales call";
}

export function callUrl(row: Row): string | null {
  const url = pickField(row, URL_KEYS);
  return url || null;
}

export function transcriptText(row: Row): string {
  const direct = pickField(row, TRANSCRIPT_KEYS);
  if (direct) return direct;
  const fallback = text(row.transcript_markdown);
  return fallback;
}

export function externalAttendeeEmail(
  row: Row,
  companyDomain: string,
): string | null {
  const domain = companyDomain.trim().toLowerCase().replace(/^@/, "");
  const emails = new Set<string>();
  for (const key of INVITEE_KEYS) emailsIn(row[key], emails);
  emailsIn(row, emails);

  for (const email of emails) {
    if (domain && domainOf(email) === domain) continue;
    return email;
  }
  return null;
}

// Keeps the newest distinct calls up to `limit`.
export function takeRecentCalls(records: unknown[], limit: number): Row[] {
  const rows = records.flatMap((record) => asRows(record));
  const seen = new Set<string>();
  const sorted = [...rows].sort(
    (left, right) => callStartedAt(right) - callStartedAt(left),
  );
  const picked: Row[] = [];
  for (const row of sorted) {
    const key = callKey(row);
    if (seen.has(key)) continue;
    seen.add(key);
    picked.push(row);
    if (picked.length >= limit) break;
  }
  return picked;
}
