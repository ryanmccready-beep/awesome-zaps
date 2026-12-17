// HubSpot deal rows from a Find Deal search. Property names match the portal's CRM schema.
export type DealRow = Record<string, string | undefined> & {
  hs_object_id?: string;
  dealname?: string;
  dealstage?: string;
  hubspot_owner_id?: string;
  amount?: string;
};

const CLOSED_STAGES = new Set(["closedwon", "closedlost"]);

export function parseHubSpotDate(raw: string | undefined): number | null {
  if (!raw) {
    return null;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  const asNumber = Number(trimmed);
  if (Number.isFinite(asNumber) && asNumber > 0) {
    return asNumber;
  }
  const parsed = Date.parse(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export function isClosedDeal(deal: DealRow): boolean {
  const stage = (deal.dealstage ?? "").toLowerCase();
  return CLOSED_STAGES.has(stage);
}

export function isStaleDeal(
  deal: DealRow,
  activityProperty: string,
  cutoffMs: number,
): boolean {
  const activityMs = parseHubSpotDate(deal[activityProperty]);
  if (activityMs === null) {
    return true;
  }
  return activityMs < cutoffMs;
}

export function dealRows(data: unknown[]): DealRow[] {
  return data.filter(
    (row): row is DealRow => typeof row === "object" && row !== null,
  );
}

export function groupDealsByOwner(deals: DealRow[]): Map<string, DealRow[]> {
  const groups = new Map<string, DealRow[]>();
  for (const deal of deals) {
    const ownerId = deal.hubspot_owner_id?.trim() || "unassigned";
    const bucket = groups.get(ownerId) ?? [];
    bucket.push(deal);
    groups.set(ownerId, bucket);
  }
  return groups;
}

export function dealUrl(portalId: string, dealId: string): string {
  return `https://app.hubspot.com/contacts/${portalId}/record/0-3/${dealId}`;
}

export function formatActivityDate(
  deal: DealRow,
  activityProperty: string,
): string {
  const ms = parseHubSpotDate(deal[activityProperty]);
  if (ms === null) {
    return "no activity on file";
  }
  return new Date(ms).toISOString().slice(0, 10);
}

export function formatAmount(amount: string | undefined): string {
  const value = Number(amount);
  if (!Number.isFinite(value) || value === 0) {
    return "";
  }
  return ` — $${value.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

export function formatReport(options: {
  staleDays: number;
  portalId: string;
  activityProperty: string;
  ownerLabels: Map<string, string>;
  dealsByOwner: Map<string, DealRow[]>;
  capped: boolean;
}): string {
  const lines = [
    `*Weekly stale HubSpot deals* (no activity in ${options.staleDays} days)`,
    "",
  ];

  const ownerIds = [...options.dealsByOwner.keys()].sort((a, b) => {
    const nameA = options.ownerLabels.get(a) ?? a;
    const nameB = options.ownerLabels.get(b) ?? b;
    return nameA.localeCompare(nameB);
  });

  for (const ownerId of ownerIds) {
    const deals = options.dealsByOwner.get(ownerId) ?? [];
    const ownerName =
      options.ownerLabels.get(ownerId) ??
      (ownerId === "unassigned" ? "Unassigned" : `Owner ${ownerId}`);
    lines.push(`*${ownerName}*`);
    for (const deal of deals) {
      const dealId = deal.hs_object_id ?? "";
      const name = deal.dealname?.trim() || "Untitled deal";
      const activity = formatActivityDate(deal, options.activityProperty);
      const amount = formatAmount(deal.amount);
      const link = dealId
        ? `<${dealUrl(options.portalId, dealId)}|${name}>`
        : name;
      lines.push(`• ${link}${amount} — last activity ${activity}`);
    }
    lines.push("");
  }

  if (options.capped) {
    lines.push(
      "_List capped for this run. Raise `MAX_DEALS_PER_RUN` in `workflow.ts` or add another search page if your portal has more open deals._",
    );
  }

  return lines.join("\n").trim();
}
