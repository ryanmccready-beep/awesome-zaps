const MAX_FILENAME_LENGTH = 180;

export function cleanFilenamePart(value: string): string {
  return value
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildFileName(
  prefix: string,
  createdAt: string,
  title: string,
  noteId: string,
): string {
  const date = createdAt.slice(0, 10);
  const label = cleanFilenamePart(title || "Untitled meeting");
  return `${prefix}${date} ${label} [${noteId}].md`.slice(
    0,
    MAX_FILENAME_LENGTH,
  );
}

export function buildMarkdown(input: {
  title: string;
  link: string;
  owner: string;
  createdAt: string;
  summary: string;
  privateNotes: string;
  transcript: string;
}): string {
  const sections = [
    `# ${input.title || "Untitled meeting"}`,
    "",
    `- **Granola link:** ${input.link}`,
    `- **Recorded by:** ${input.owner}`,
    `- **Created:** ${input.createdAt}`,
    "",
  ];
  if (input.summary) {
    sections.push("## Summary", "", input.summary, "");
  }
  if (input.privateNotes) {
    sections.push("## Your notes", "", input.privateNotes, "");
  }
  if (input.transcript) {
    sections.push("## Transcript", "", input.transcript, "");
  }
  return sections.join("\n").trimEnd() + "\n";
}
