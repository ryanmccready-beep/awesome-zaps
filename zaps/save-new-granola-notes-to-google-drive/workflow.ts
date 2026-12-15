import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  DRIVE_FOLDER_ID,
  FILENAME_PREFIX,
  GRANOLA_API_KEY,
  LOOKBACK_HOURS,
  MAX_TRANSCRIPT_CHARS,
  WINDOW_MINUTES,
} from "./config.ts";
import { buildFileName, buildMarkdown } from "./lib/markdown.ts";

const sdk = createZapierSdk();

const GRANOLA = "https://public-api.granola.ai/v1";
// Granola returns at most 30 notes a page; a busier hour than this is cut, never looped forever.
const MAX_PAGES = 5;

// The hourly schedule trigger sends nothing the zap reads; the schema only checks that the input parses.
const InputSchema = z.object({}).loose();

const ListSchema = z
  .object({
    notes: z
      .array(z.object({ id: z.string(), created_at: z.string() }).loose())
      .default([]),
    hasMore: z.boolean().default(false),
    cursor: z.string().nullable().optional(),
  })
  .loose();

const PersonSchema = z
  .object({ name: z.string().nullable().optional(), email: z.string() })
  .loose();

const TranscriptItemSchema = z
  .object({
    speaker: z
      .object({
        source: z.string().optional(),
        attribution: z.string().optional(),
        diarization_label: z.string().optional(),
        name: z.string().optional(),
      })
      .loose()
      .optional(),
    text: z.string().default(""),
  })
  .loose();

const NoteSchema = z
  .object({
    id: z.string(),
    title: z.string().nullable().optional(),
    owner: PersonSchema,
    web_url: z.string(),
    created_at: z.string(),
    summary_markdown: z.string().nullable().optional(),
    summary_text: z.string().nullable().optional(),
    private_notes_markdown: z.string().nullable().optional(),
    transcript: z.array(TranscriptItemSchema).nullable().optional(),
  })
  .loose();

const TranscriptPageSchema = z
  .object({
    transcript: z.array(TranscriptItemSchema).default([]),
    hasMore: z.boolean().default(false),
    cursor: z.string().nullable().optional(),
  })
  .loose();

// Zapier's Granola connection doesn't work with the public API, so the key goes in the header and no connection is passed.
async function granola(path: string): Promise<Response> {
  return sdk.fetch(`${GRANOLA}${path}`, {
    headers: { Authorization: `Bearer ${GRANOLA_API_KEY}` },
  });
}

async function granolaJson(path: string): Promise<unknown> {
  const response = await granola(path);
  if (!response.ok) {
    throw new Error(
      `Granola returned ${response.status} for ${path}: ${await response.text()}`,
    );
  }
  return response.json();
}

function speakerLabel(item: z.infer<typeof TranscriptItemSchema>): string {
  const speaker = item.speaker ?? {};
  if (speaker.attribution === "me") return "Me";
  if (speaker.name) return speaker.name;
  if (speaker.attribution === "them") return "Them";
  if (speaker.diarization_label) return speaker.diarization_label;
  return speaker.source === "microphone" ? "Me" : "Them";
}

function transcriptText(items: z.infer<typeof TranscriptItemSchema>[]): string {
  return items
    .map((item) => `${speakerLabel(item)}: ${item.text}`)
    .join("\n")
    .slice(0, MAX_TRANSCRIPT_CHARS);
}

async function readNote(id: string) {
  const response = await granola(`/notes/${id}?include=transcript`);
  if (response.ok) {
    const note = NoteSchema.parse(await response.json());
    return { note, transcript: transcriptText(note.transcript ?? []) };
  }
  // Granola refuses to inline a long transcript; read the note without it, then the transcript in pages.
  if (response.status !== 413) {
    throw new Error(
      `Granola returned ${response.status} for note ${id}: ${await response.text()}`,
    );
  }
  const note = NoteSchema.parse(await granolaJson(`/notes/${id}`));
  const items: z.infer<typeof TranscriptItemSchema>[] = [];
  let cursor: string | null | undefined;
  let chars = 0;
  do {
    const page = TranscriptPageSchema.parse(
      await granolaJson(
        `/notes/${id}/transcript?page_size=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`,
      ),
    );
    items.push(...page.transcript);
    chars += page.transcript.reduce((sum, item) => sum + item.text.length, 0);
    cursor = page.hasMore ? page.cursor : null;
  } while (cursor && chars < MAX_TRANSCRIPT_CHARS);
  return { note, transcript: transcriptText(items) };
}

const workflow = defineDurable(
  "save-new-granola-notes-to-google-drive",
  async (ctx, rawInput) => {
    InputSchema.parse(
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput,
    );

    const window = await ctx.step("set-window", async () => {
      const now = Date.now();
      return {
        updatedAfter: new Date(now - WINDOW_MINUTES * 60_000).toISOString(),
        createdAfter: new Date(now - LOOKBACK_HOURS * 3_600_000).toISOString(),
      };
    });

    // A note reaches the API once Granola has summarized it, which updates it, so "updated this hour" catches new
    // notes. The created_after filter drops older notes that were only edited.
    const noteIds = await ctx.step("list-new-notes", async () => {
      const ids: string[] = [];
      let cursor: string | null | undefined;
      let pages = 0;
      do {
        const page = ListSchema.parse(
          await granolaJson(
            `/notes?updated_after=${encodeURIComponent(window.updatedAfter)}&created_after=${encodeURIComponent(window.createdAfter)}&page_size=30${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`,
          ),
        );
        ids.push(...page.notes.map((n) => n.id));
        cursor = page.hasMore ? page.cursor : null;
        pages += 1;
      } while (cursor && pages < MAX_PAGES);
      return ids;
    });

    if (noteIds.length === 0) {
      return { skipped: true, reason: "no-new-notes" };
    }

    const saved = [];
    for (const id of noteIds) {
      const note = await ctx.step(`read-note-${id}`, async () => {
        const { note: raw, transcript } = await readNote(id);
        const fileName = buildFileName(
          FILENAME_PREFIX,
          raw.created_at,
          raw.title ?? "Untitled meeting",
          id,
        );
        return {
          fileName,
          markdown: buildMarkdown({
            title: raw.title ?? "Untitled meeting",
            link: raw.web_url,
            owner: raw.owner.name ?? raw.owner.email,
            createdAt: raw.created_at,
            summary: raw.summary_markdown ?? raw.summary_text ?? "",
            privateNotes: raw.private_notes_markdown ?? "",
            transcript,
          }),
        };
      });

      const existing = await ctx.step(`find-existing-file-${id}`, async () =>
        sdk.runAction({
          appKey: "google-drive",
          actionType: "search",
          actionKey: "file_v2",
          connection: "google-drive",
          inputs: {
            title: note.fileName,
            folder: DRIVE_FOLDER_ID,
            search_type: "exact",
          },
        }),
      );
      if (existing.data.length > 0) {
        saved.push({ id, status: "duplicate" as const });
        continue;
      }

      const file = await ctx.step(`save-markdown-${id}`, async () =>
        sdk.runAction({
          appKey: "google-drive",
          actionType: "write",
          actionKey: "newtxtfile",
          connection: "google-drive",
          inputs: {
            file: note.markdown,
            title: note.fileName,
            folder: DRIVE_FOLDER_ID,
            convert: false,
          },
        }),
      );
      saved.push({
        id,
        status: "saved" as const,
        file: file.data[0] ?? null,
        fileName: note.fileName,
      });
    }

    return {
      notes: noteIds.length,
      saved: saved.filter((row) => row.status === "saved").length,
      duplicates: saved.filter((row) => row.status === "duplicate").length,
      results: saved,
    };
  },
);

export default workflow;
