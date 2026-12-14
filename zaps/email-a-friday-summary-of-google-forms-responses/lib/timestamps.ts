// Google Sheets shows a form's Timestamp as wall-clock text in the spreadsheet's time zone and date order, such as
// "12/14/2026 14:05:09" in the US, so the text needs both to become an instant.

function zoneOffsetMs(instant: number, timeZone: string): number {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  });
  // A number, not a Date: the durable runtime rejects `new Date` outside a step.
  const parts = formatter.formatToParts(instant);
  const part = (type: string) =>
    Number(parts.find((entry) => entry.type === type)?.value ?? 0);
  const wall = Date.UTC(
    part("year"),
    part("month") - 1,
    part("day"),
    part("hour"),
    part("minute"),
    part("second"),
  );
  return wall - instant;
}

// Returns null for text that isn't a date, or whose day and month don't fit the date order.
export function parseTimestamp(
  text: string,
  dateOrder: string,
  timeZone: string,
): number | null {
  const iso =
    /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(
      text,
    );
  const local =
    /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}),?(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AP]M)?)?/i.exec(
      text,
    );
  const match = iso ?? local;
  if (!match) return null;

  const [, a = "", b = "", c = "", hh = "0", mm = "0", ss = "0", meridiem] =
    match;
  const [year, month, day] = iso
    ? [a, b, c]
    : dateOrder === "DMY"
      ? [c, b, a]
      : [c, a, b];
  let hour = Number(hh) % (meridiem ? 12 : 24);
  if (meridiem?.toUpperCase() === "PM") hour += 12;
  if (Number(month) < 1 || Number(month) > 12) return null;
  if (Number(day) < 1 || Number(day) > 31) return null;

  const wall = Date.UTC(
    Number(year),
    Number(month) - 1,
    Number(day),
    hour,
    Number(mm),
    Number(ss),
  );
  return wall - zoneOffsetMs(wall, timeZone);
}
