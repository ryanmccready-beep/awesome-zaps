import type { DurableContext } from "@zapier/zapier-durable";
import { z } from "zod";

type SlackSdk = {
  fetch: (url: string, options: { connection: string }) => Promise<Response>;
};

const AuthSchema = z
  .object({
    ok: z.boolean(),
    error: z.string().optional(),
    user_id: z.string().optional(),
  })
  .loose();

const SearchSchema = z
  .object({
    ok: z.boolean(),
    error: z.string().optional(),
    messages: z
      .object({
        matches: z
          .array(
            z
              .object({
                ts: z.string(),
                text: z.string().default(""),
                user: z.string().optional(),
                username: z.string().optional(),
                permalink: z.string().default(""),
                channel: z
                  .object({
                    id: z.string(),
                    name: z.string().optional(),
                    is_im: z.boolean().optional(),
                    is_mpim: z.boolean().optional(),
                  })
                  .loose(),
              })
              .loose(),
          )
          .default([]),
        paging: z
          .object({ pages: z.number().default(1) })
          .loose()
          .optional(),
      })
      .loose()
      .optional(),
  })
  .loose();

export type OpenLoop = {
  from: string;
  where: string;
  text: string;
  link: string;
};

type Match = NonNullable<
  z.infer<typeof SearchSchema>["messages"]
>["matches"][number];

function place(m: Match): string {
  const thread = /[?&]thread_ts=(\d+\.\d+)/.exec(m.permalink)?.[1];
  const dm = m.channel.is_im || m.channel.is_mpim;
  return `${m.channel.id}:${thread ?? (dm ? "" : m.ts)}`;
}

function trim(m: Match) {
  return {
    ts: m.ts,
    user: m.user,
    from: m.username ?? "",
    where:
      m.channel.is_im || m.channel.is_mpim ? "DM" : `#${m.channel.name ?? ""}`,
    place: place(m),
    text: m.text.slice(0, 280),
    link: m.permalink,
  };
}

async function getJson(
  sdk: SlackSdk,
  url: string,
  connection: string,
): Promise<unknown> {
  const response = await sdk.fetch(url, { connection });
  if (!response.ok) {
    throw new Error(`${connection} returned ${response.status} for ${url}`);
  }
  return response.json();
}

export async function findSlackUserId(sdk: SlackSdk): Promise<string> {
  const body = AuthSchema.parse(
    await getJson(sdk, "https://slack.com/api/auth.test", "slack"),
  );
  if (!body.ok || !body.user_id) {
    throw new Error(`Slack couldn't identify the user: ${body.error}`);
  }
  return body.user_id;
}

async function searchSlack(
  ctx: DurableContext,
  sdk: SlackSdk,
  name: string,
  query: string,
  searchPages: number,
): Promise<ReturnType<typeof trim>[]> {
  const found: ReturnType<typeof trim>[] = [];
  for (let page = 1; page <= searchPages; page++) {
    if (page > 1) {
      await ctx.wait(`pause-${name}-${page}`, 3);
    }
    const result = await ctx.step({
      name: `search-${name}-${page}`,
      retryDelaySeconds: 60,
      run: async () => {
        const body = SearchSchema.parse(
          await getJson(
            sdk,
            `https://slack.com/api/search.messages?query=${encodeURIComponent(query)}&count=100&page=${page}&sort=timestamp`,
            "slack",
          ),
        );
        if (!body.ok) {
          throw new Error(`Slack search failed: ${body.error}`);
        }
        return {
          matches: (body.messages?.matches ?? []).map(trim),
          pages: body.messages?.paging?.pages ?? 1,
        };
      },
    });
    found.push(...result.matches);
    if (page >= result.pages) {
      break;
    }
  }
  return found;
}

export async function findUnansweredOpenLoops(
  ctx: DurableContext,
  sdk: SlackSdk,
  me: string,
  sinceIso: string,
  dayBefore: string,
  searchPages: number,
): Promise<OpenLoop[]> {
  const after = `after:${dayBefore}`;
  const cutoff = Date.parse(sinceIso) / 1000;
  const asks = [
    ...(await searchSlack(
      ctx,
      sdk,
      "mentions",
      `<@${me}> ${after}`,
      searchPages,
    )),
    ...(await searchSlack(ctx, sdk, "dms", `to:me ${after}`, searchPages)),
  ].filter(
    (m, i, all) =>
      m.user !== me &&
      Number(m.ts) >= cutoff &&
      all.findIndex((n) => n.link === m.link) === i,
  );
  const lastReply = new Map<string, number>();
  for (const m of await searchSlack(
    ctx,
    sdk,
    "mine",
    `from:me ${after}`,
    searchPages,
  )) {
    lastReply.set(m.place, Math.max(lastReply.get(m.place) ?? 0, Number(m.ts)));
  }
  return asks
    .filter((m) => (lastReply.get(m.place) ?? 0) < Number(m.ts))
    .map(({ from, where, text, link }) => ({ from, where, text, link }));
}
