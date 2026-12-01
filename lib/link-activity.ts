import { COLLECTIONS, dbWired, scoped } from "./db";
import { currentTenantId } from "./tenant";

/**
 * What people do with their links: an invite opened, an answer given, a handed-over follow-up
 * opened. Leaders see it on their cards. Kept per tenant; skipped when no database is set up.
 *
 * Server-only.
 */

export type LinkEvent = "invite_opened" | "invite_coming" | "invite_not_coming" | "handoff_opened" | "handoff_logged";

type Row = { contactId: string; event: LinkEvent; at: Date; by?: string };

export async function recordLinkEvent(tenantId: string | undefined, contactId: string, event: LinkEvent, by?: string) {
  if (!dbWired() || !tenantId) return;
  try {
    const col = await scoped<Row & { tenantId: string }>(COLLECTIONS.linkActivity, tenantId);
    await col.insert({ contactId, event, at: new Date(), ...(by ? { by } : {}) });
  } catch {
    // A lost activity row must never break the page someone is looking at.
  }
}

export type LinkSummary = { opened: boolean; answer: "coming" | "not_coming" | null; at: string | null };

/** The latest invite state per contact, for the cards and the roster. */
export async function linkSummaries(contactIds: string[]): Promise<Record<string, LinkSummary>> {
  const out: Record<string, LinkSummary> = {};
  if (!dbWired() || contactIds.length === 0) return out;
  const tenantId = await currentTenantId();
  if (!tenantId) return out;
  try {
    const col = await scoped<Row & { tenantId: string }>(COLLECTIONS.linkActivity, tenantId);
    const rows = await col.find({ contactId: { $in: contactIds }, event: { $in: ["invite_opened", "invite_coming", "invite_not_coming"] } } as never);
    rows.sort((a, b) => +new Date(a.at) - +new Date(b.at));
    for (const r of rows) {
      const s = out[r.contactId] ?? { opened: false, answer: null, at: null };
      s.opened = true;
      if (r.event === "invite_coming") s.answer = "coming";
      if (r.event === "invite_not_coming") s.answer = "not_coming";
      s.at = new Date(r.at).toISOString();
      out[r.contactId] = s;
    }
  } catch {
    return {};
  }
  return out;
}
