type Json = Record<string, unknown>;

/** Label titles from a GitLab webhook's `labels` array. */
export function labelTitles(event: Json): string[] {
  const raw = Array.isArray(event.labels) ? (event.labels as unknown[]) : [];
  return raw
    .map((label) => {
      const record =
        label !== null && typeof label === "object" ? (label as Json) : null;
      const text =
        typeof label === "string"
          ? label
          : String(record?.title ?? record?.name ?? "").trim();
      return text;
    })
    .filter(Boolean);
}

function asRecord(value: unknown): Json | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Json)
    : null;
}

/** A GitLab webhook body, wherever the trigger puts it. */
export function gitlabEvent(input: unknown): Json | null {
  const places: unknown[] = [input];
  if (input !== null && typeof input === "object") {
    for (const value of Object.values(input)) {
      places.push(value);
      if (value !== null && typeof value === "object") {
        places.push(...Object.values(value as Json));
      }
    }
  }
  for (const place of places) {
    let value = place;
    if (typeof value === "string" && value.includes("object_kind")) {
      try {
        value = JSON.parse(value);
      } catch {
        continue;
      }
    }
    const record = asRecord(value);
    if (record && typeof record.object_kind === "string") return record;
  }
  return null;
}

/** True when the text holds this merge request's link (digits after the URL are not part of it). */
export function mentionsMr(text: string, webUrl: string): boolean {
  let from = 0;
  for (;;) {
    const at = text.indexOf(webUrl, from);
    if (at < 0) return false;
    const next = text.charAt(at + webUrl.length);
    if (!/[0-9]/.test(next)) return true;
    from = at + webUrl.length;
  }
}

export interface MergeRequestView {
  projectId: string;
  iid: string;
  title: string;
  webUrl: string;
  state: string;
  draft: boolean;
  labels: string[];
  authorName: string;
  repoName: string;
  repoUrl: string;
}

function textOf(value: unknown): string {
  if (typeof value === "string") return value;
  return typeof value === "number" ? String(value) : "";
}

function labelsOf(body: Json): string[] {
  const labels = body.labels;
  if (!Array.isArray(labels)) return [];
  return labels
    .map((label) =>
      typeof label === "string" ? label : textOf(asRecord(label)?.name),
    )
    .filter(Boolean);
}

export function slimFromGitlabApi(body: unknown): MergeRequestView | null {
  const mr = asRecord(body);
  if (!mr) return null;
  const author = asRecord(mr.author) ?? {};
  const webUrl = textOf(mr.web_url);
  if (!webUrl) return null;
  const repoUrl = webUrl.split("/-/merge_requests/")[0] ?? "";
  const repoName = repoUrl.split("/").filter(Boolean).pop() ?? "";
  return {
    projectId: textOf(mr.project_id),
    iid: textOf(mr.iid),
    title: textOf(mr.title),
    webUrl,
    state: textOf(mr.state) || "opened",
    draft: mr.draft === true || mr.work_in_progress === true,
    labels: labelsOf(mr),
    authorName: textOf(author.name) || textOf(author.username) || "unknown",
    repoName,
    repoUrl,
  };
}

export function parseRequiredLabels(raw: string): string[] {
  return raw
    .split(",")
    .map((label) => label.trim())
    .filter(Boolean);
}

export function hasAllLabels(labels: string[], required: string[]): boolean {
  return required.every((label) => labels.includes(label));
}

/**
 * True when this webhook event could newly put a labelled merge request in the
 * review queue (opened or became ready, or gained labels).
 */
export function eventWantsPost(event: Json, required: string[]): boolean {
  if (event.object_kind !== "merge_request") return false;
  const attrs = asRecord(event.object_attributes) ?? {};
  if (attrs.state !== "opened") return false;
  if (attrs.draft === true || attrs.work_in_progress === true) return false;
  if (!hasAllLabels(labelTitles(event), required)) return false;
  const changes = asRecord(event.changes) ?? {};
  const action = textOf(attrs.action);
  return (
    action === "open" ||
    action === "reopen" ||
    !!changes.draft ||
    !!changes.labels ||
    !!changes.title
  );
}

/** Numeric project and merge request ids from a webhook event. */
export function namedMergeRequest(
  event: Json,
): { projectId: string; iid: string } | null {
  const projectId = textOf(asRecord(event.project)?.id);
  const iid = textOf(asRecord(event.object_attributes)?.iid);
  return /^\d+$/.test(projectId) && /^\d+$/.test(iid)
    ? { projectId, iid }
    : null;
}

function esc(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** One-line Slack post for the reviews channel. */
export function postText(mr: MergeRequestView): string {
  const lead = mr.title.match(
    /^\s*((?:\[[^\]]+\]\s*)?)([A-Z][A-Z0-9]+-\d+)\s*:?\s*(.*)$/,
  );
  const ticketKey = lead ? lead[2] : null;
  const shownTitle =
    lead && (lead[1] + lead[3]).trim() ? (lead[1] + lead[3]).trim() : mr.title;
  let text = ":gitlab: ";
  if (ticketKey) {
    text += `*${ticketKey}* `;
  }
  text += `<${mr.webUrl}|${esc(shownTitle)}> · by ${esc(mr.authorName)}`;
  if (mr.repoName && mr.repoUrl) {
    text += ` in <${mr.repoUrl}|${esc(mr.repoName)}>`;
  }
  return text;
}
