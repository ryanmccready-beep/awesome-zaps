import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  BOT_NAME,
  LIST_TO_CHANNEL_ID,
  LOOKBACK_DAYS,
  MAX_ITEMS,
  SCHEDULE_TIMEZONE,
  SEARCH_PAGES,
} from "./config.ts";
import {
  findSlackUserId,
  findUnansweredOpenLoops,
} from "./lib/slack-open-loops.ts";

const sdk = createZapierSdk();

const DAY_MS = 24 * 60 * 60 * 1000;
const CALENDAR =
  "https://www.googleapis.com/calendar/v3/calendars/primary/events";

const InputSchema = z.object({}).loose();

const EventsSchema = z
  .object({
    items: z
      .array(
        z
          .object({
            eventType: z.string().optional(),
            status: z.string().optional(),
            start: z
              .object({
                dateTime: z.string().optional(),
                date: z.string().optional(),
              })
              .loose(),
            end: z
              .object({
                dateTime: z.string().optional(),
                date: z.string().optional(),
              })
              .loose(),
          })
          .loose(),
      )
      .default([]),
  })
  .loose();

function todayInZone(timeZone: string, at: number): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(at));
}

function isOutOfOfficeToday(
  items: z.infer<typeof EventsSchema>["items"],
  today: string,
): boolean {
  for (const e of items) {
    if (e.status === "cancelled") {
      continue;
    }
    if (e.eventType !== "outOfOffice") {
      continue;
    }
    const startDate = e.start.date ?? e.start.dateTime?.slice(0, 10);
    const endDate = e.end.date ?? e.end.dateTime?.slice(0, 10);
    if (!startDate) {
      continue;
    }
    // All-day OOO ends on the morning after the last day off.
    const lastDay = endDate ? new Date(`${endDate}T00:00:00Z`) : null;
    if (lastDay) {
      lastDay.setUTCDate(lastDay.getUTCDate() - 1);
    }
    const lastDayStr = lastDay?.toISOString().slice(0, 10) ?? startDate;
    if (today >= startDate && today <= lastDayStr) {
      return true;
    }
  }
  return false;
}

function formatList(
  dateLabel: string,
  openLoops: { from: string; where: string; text: string; link: string }[],
): string {
  const lines = openLoops.slice(0, MAX_ITEMS).map((m) => {
    const snippet = m.text.replace(/\s+/g, " ").trim() || "(no text)";
    const label = m.from || "Someone";
    return `• ${label} in ${m.where}: ${snippet} ${m.link}`;
  });
  const header = `*Weekday waiting list: ${dateLabel}*\n${openLoops.length} mention${openLoops.length === 1 ? "" : "s"} or DM${openLoops.length === 1 ? "" : "s"} still need a reply:\n`;
  return header + lines.join("\n");
}

const workflow = defineDurable(
  "dm-yourself-weekday-unanswered-slack-mentions-and-dms",
  async (ctx, rawInput) => {
    InputSchema.parse(
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput,
    );

    const window = await ctx.step("set-window", async () => {
      const now = Date.now();
      const since = new Date(now - LOOKBACK_DAYS * DAY_MS);
      return {
        now: new Date(now).toISOString(),
        since: since.toISOString(),
        dayBefore: new Date(since.getTime() - DAY_MS)
          .toISOString()
          .slice(0, 10),
        today: todayInZone(SCHEDULE_TIMEZONE, now),
      };
    });

    const outOfOffice = await ctx.step(
      "check-out-of-office-today",
      async () => {
        const dayStart = new Date(`${window.today}T12:00:00.000Z`);
        dayStart.setUTCDate(dayStart.getUTCDate() - 2);
        const dayEnd = new Date(`${window.today}T12:00:00.000Z`);
        dayEnd.setUTCDate(dayEnd.getUTCDate() + 2);
        const response = await sdk.fetch(
          `${CALENDAR}?timeMin=${encodeURIComponent(dayStart.toISOString())}&timeMax=${encodeURIComponent(dayEnd.toISOString())}&singleEvents=true&maxResults=50`,
          { connection: "google-calendar" },
        );
        if (!response.ok) {
          throw new Error(
            `google-calendar returned ${response.status} for today's events`,
          );
        }
        const body = EventsSchema.parse(await response.json());
        return isOutOfOfficeToday(body.items, window.today);
      },
    );

    if (outOfOffice) {
      return { sent: false, reason: "out-of-office-today" };
    }

    const me = await ctx.step("find-me", async () => findSlackUserId(sdk));

    const openLoops = await findUnansweredOpenLoops(
      ctx,
      sdk,
      me,
      window.since,
      window.dayBefore,
      SEARCH_PAGES,
    );

    if (openLoops.length === 0) {
      return { sent: false, reason: "nothing-waiting", count: 0 };
    }

    const dateLabel = window.today;
    const text = formatList(dateLabel, openLoops);

    const channel = LIST_TO_CHANNEL_ID.trim();
    const sent = channel
      ? await ctx.step("post-waiting-list", async () =>
          sdk.runAction({
            appKey: "slack",
            actionType: "write",
            actionKey: "channel_message",
            connection: "slack",
            inputs: {
              channel,
              text,
              as_bot: "yes",
              username: BOT_NAME,
              link_names: "no",
              unfurl: "no",
            },
          }),
        )
      : await ctx.step("send-waiting-list", async () =>
          sdk.runAction({
            appKey: "slack",
            actionType: "write",
            actionKey: "direct_message",
            connection: "slack",
            inputs: {
              channel: me,
              text,
              as_bot: "yes",
              username: BOT_NAME,
              unfurl: "no",
              add_edit_link: "no",
            },
          }),
        );

    return {
      count: openLoops.length,
      sent: sent.data[0] ?? null,
      delivery: channel ? "channel" : "dm",
    };
  },
);

export default workflow;
