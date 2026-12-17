// Facebook Lead Ads payloads vary by trigger version and form. Names may be lowercase or uppercase keys.
const MISSING = "missing sample data";

function clean(value: unknown): string {
  if (typeof value !== "string") return "";
  const text = value.trim();
  return text.toLowerCase() === MISSING ? "" : text;
}

function firstString(input: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const text = clean(input[key]);
    if (text) return text;
  }
  return "";
}

export function leadEmail(input: Record<string, unknown>): string {
  return firstString(input, ["email", "EMAIL", "work_email", "WORK_EMAIL"]);
}

export function leadPhone(input: Record<string, unknown>): string {
  return firstString(input, [
    "phone_number",
    "PHONE_NUMBER",
    "phone",
    "PHONE",
    "mobile_phone",
    "MOBILE_PHONE",
  ]);
}

export function leadNames(input: Record<string, unknown>): {
  firstName: string;
  lastName: string;
} {
  const firstName = firstString(input, [
    "first_name",
    "FIRST_NAME",
    "firstname",
    "FIRSTNAME",
  ]);
  const lastName = firstString(input, [
    "last_name",
    "LAST_NAME",
    "lastname",
    "LASTNAME",
  ]);
  if (firstName || lastName) return { firstName, lastName };

  const full = firstString(input, ["full_name", "FULL_NAME", "name", "NAME"]);
  const [given = "", ...family] = full.split(/\s+/).filter(Boolean);
  return { firstName: given, lastName: family.join(" ") };
}
