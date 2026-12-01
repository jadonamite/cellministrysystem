import { cookies } from "next/headers";
import { getEvent } from "./events";
import { currentTenantId } from "./tenant";
import { HANDOFF_TTL, INVITE_TTL, firstName, sealLink } from "./links";
import type { Contact } from "./types";

/**
 * Builds invite and hand-over link paths for the contacts on a page, in one pass so the
 * event and tenant are read once. Returns null paths when links can't be made (no secret).
 *
 * Server-only.
 */
export async function linkMinter() {
  const store = await cookies();
  const event = getEvent(store.get("active_event")?.value);
  const tenantId = (await currentTenantId()) ?? undefined;
  const now = Date.now();
  const can = Boolean(process.env.CALLCENTER_SESSION_SECRET);
  const eventStart = event.id === "none" ? undefined : event.eventStart;

  return {
    eventName: event.name,
    invite(c: Pick<Contact, "id" | "name" | "broughtBy">, origin?: string): string | null {
      // An invite to "No active event" would be worse than none; the plain message goes instead.
      if (!can || event.id === "none") return null;
      return `/i/${sealLink({ k: "i", c: c.id, n: firstName(c.name), e: event.name, s: eventStart, b: c.broughtBy || undefined, o: origin, t: tenantId, x: now + INVITE_TTL })}`;
    },
    handoff(c: Pick<Contact, "id" | "name" | "phone" | "broughtBy">, by: string, origin?: string, last?: string): string | null {
      if (!can) return null;
      return `/f/${sealLink({ k: "f", c: c.id, n: c.name, p: c.phone, e: event.name, b: c.broughtBy || undefined, o: origin, l: last, by, t: tenantId, x: now + HANDOFF_TTL })}`;
    },
  };
}
