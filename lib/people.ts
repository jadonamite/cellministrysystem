import { randomUUID } from "crypto";
import { apiGet, loadEvents } from "./live-data";
import { outreachWired } from "./outreach-api";
import { COLLECTIONS, dbWired, scoped } from "./db";
import { getUnits } from "./groups";
import type { Structure } from "./structure";
import { loadFoundation } from "./leader-reports";

/**
 * The three groups of people under every cell, read from e-register:
 *   members      everyone verified in a cell, excos and leaders included
 *   new members  invited people who honoured the invitation (came to a service or a program)
 *   invitees     everyone reached out to who hasn't come yet
 * A new member becomes a member after MEMBER_AFTER Sunday or Wednesday services; e-register makes that
 * change when the attendance is marked.
 *
 * Server-only.
 */

export const MEMBER_AFTER = 3;
const WEEK = 7 * 86_400_000;

export type Group = "member" | "new_member" | "invitee";

export const EXCO_ROLES = [
  { code: "CL", label: "Cell Leader" },
  { code: "ACL", label: "Assistant Cell Leader" },
  { code: "BST", label: "Bible Study Teacher" },
  { code: "CS", label: "Cell Secretary" },
  { code: "CFC", label: "Cell Follow-up Coordinator" },
] as const;
export type ExcoCode = (typeof EXCO_ROLES)[number]["code"];

export interface PersonRow {
  id: string;
  name: string;
  phone: string;
  group: Group;
  unitId: string | null;
  unitName: string | null;
  /** register role and exco roles, as labels */
  roles: string[];
  excos: ExcoCode[];
  department: string | null;
  /** Foundation School: 0 not started, 1-7 in that class, 8 graduated (reported by leaders) */
  fsStage: number;
  services: number;
  sundays: number;
  wednesdays: number;
  lastSeen: string | null;
  /** service dates in the last year: yyyy-mm-dd plus S (Sunday) or W (Wednesday) */
  dates: string[];
  /** when they were first put on the register */
  joinedAt: string | null;
  movedUpAt: string | null;
  /** promoted to member in the last 7 days */
  movedUpRecently: boolean;
  /** first-timer with enough services but no cell to join yet */
  needsCell: boolean;
  /** where this row came from: the register, or an outreach invite */
  source: "register" | "invite";
  invitedFor: string | null;
}

type RegisterPerson = {
  id: string;
  name: string;
  phone: string;
  status: "Member" | "FirstTimer";
  cell: string | null;
  role: string;
  department: string | null;
  services: number;
  sundays: number;
  wednesdays: number;
  lastSeen: string | null;
  promotedAt: string | null;
  createdAt: string | null;
  dates?: string[];
};
type Invite = { id: string; name: string; phone: string; groupId: string };
type ExcoDoc = { _id: string; tenantId: string; personId: string; unitId: string; role: ExcoCode };

const REGISTER_ROLE: Record<string, string> = {
  "Cell Leader": "Cell Leader",
  BST: "Bible Study Teacher",
  "Senior Cell Leader": "Senior Cell Leader",
  "Team Lead": "Team Lead",
  Pastor: "Pastor",
};

export function normPhone(p: string): string {
  return (p ?? "").replace(/[^\d+]/g, "").replace(/^\+?234/, "0");
}

async function loadExcos(tenantId: string): Promise<ExcoDoc[]> {
  if (!dbWired()) return [];
  try {
    return await (await scoped<ExcoDoc>(COLLECTIONS.excos, tenantId)).find();
  } catch {
    return [];
  }
}

/** Everyone the signed-in person may see, each in one of the three groups. */
export async function loadPeople(s: Structure): Promise<PersonRow[]> {
  if (!s.tenantId || !outreachWired()) return [];
  const [register, events, units, excos, foundation] = await Promise.all([
    apiGet<{ people: RegisterPerson[]; checkedIn: string[] }>("/api/outreach/people", { revalidate: 60, tags: ["outreach", "people"] }),
    loadEvents(),
    getUnits(s.tenantId),
    loadExcos(s.tenantId),
    loadFoundation(s.tenantId),
  ]);
  const inviteLists = await Promise.all(
    events.map(async (e) => ({ event: e.name, list: (await apiGet<Invite[]>(`/api/outreach/contacts?eventId=${e.id}`)) ?? [] }))
  );

  // e-register knows units by their old id (imported) or by name (a member's cell is a name).
  const visible = new Map(s.rows.map((r) => [r.id, r]));
  const byRef = new Map<string, string>();
  for (const u of units as (typeof units[number] & { sourceId?: string })[]) {
    byRef.set(u._id, u._id);
    if (u.sourceId) byRef.set(u.sourceId, u._id);
  }
  const cellByName = new Map<string, string>();
  for (const r of s.rows) if (r.kind === "cell" && !r.canAdd) cellByName.set(r.name.toLowerCase(), r.id);
  // Fall back to every cell in the tenant so a member's cell resolves even outside the visible branch.
  const leafId = s.levels.at(-1)?.id;
  const allCells = new Map<string, string>();
  for (const u of units) if (u.levelId === leafId && u.kind !== "department") allCells.set(u.name.toLowerCase(), u._id);
  const cellId = (name: string | null) => (name ? (cellByName.get(name.toLowerCase()) ?? allCells.get(name.toLowerCase()) ?? null) : null);

  const excosOf = new Map<string, ExcoCode[]>();
  for (const x of excos) excosOf.set(x.personId, [...(excosOf.get(x.personId) ?? []), x.role]);
  const label = (c: ExcoCode) => EXCO_ROLES.find((r) => r.code === c)!.label;

  // Latest invite per phone decides the cell that invited them.
  const inviteByPhone = new Map<string, Invite & { event: string }>();
  for (const { event, list } of inviteLists) for (const c of list) {
    const p = normPhone(c.phone);
    if (p && !inviteByPhone.has(p)) inviteByPhone.set(p, { ...c, event });
  }
  const checkedIn = new Set((register?.checkedIn ?? []).map(normPhone));
  const onRegister = new Set<string>();

  const now = Date.now();
  const rows: PersonRow[] = [];
  for (const p of register?.people ?? []) {
    const phone = normPhone(p.phone);
    onRegister.add(phone);
    const invite = inviteByPhone.get(phone);
    const unitId = cellId(p.cell) ?? (invite ? (byRef.get(String(invite.groupId)) ?? null) : null);
    const ex = excosOf.get(p.id) ?? [];
    const roles = [...new Set([...(REGISTER_ROLE[p.role] ? [REGISTER_ROLE[p.role]] : []), ...ex.map(label)])];
    rows.push({
      id: p.id,
      name: p.name,
      phone,
      group: p.status === "Member" ? "member" : "new_member",
      unitId,
      unitName: unitId ? (visible.get(unitId)?.name ?? null) : null,
      roles,
      excos: ex,
      department: p.department,
      fsStage: foundation.get(p.id)?.stage ?? 0,
      services: p.services,
      sundays: p.sundays,
      wednesdays: p.wednesdays,
      lastSeen: p.lastSeen,
      dates: p.dates ?? [],
      joinedAt: p.createdAt,
      movedUpAt: p.promotedAt,
      movedUpRecently: Boolean(p.promotedAt && now - Date.parse(p.promotedAt) < WEEK),
      needsCell: p.status === "FirstTimer" && p.services >= MEMBER_AFTER && !unitId,
      source: "register",
      invitedFor: invite?.event ?? null,
    });
  }
  for (const [phone, c] of inviteByPhone) {
    if (onRegister.has(phone)) continue; // they came: counted above from the register
    const unitId = byRef.get(String(c.groupId)) ?? null;
    rows.push({
      id: `invite:${c.id}`,
      name: c.name,
      phone,
      group: checkedIn.has(phone) ? "new_member" : "invitee",
      unitId,
      unitName: unitId ? (visible.get(unitId)?.name ?? null) : null,
      roles: [],
      excos: [],
      department: null,
      fsStage: 0,
      services: 0,
      sundays: 0,
      wednesdays: 0,
      lastSeen: null,
      dates: [],
      joinedAt: null,
      movedUpAt: null,
      movedUpRecently: false,
      needsCell: false,
      source: "invite",
      invitedFor: c.event,
    });
  }

  // A leader sees only people in their branch; the admin also sees people not yet in any cell.
  return rows
    .filter((r) => (r.unitId ? visible.has(r.unitId) : s.isAdmin))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function counts(rows: PersonRow[]) {
  return {
    member: rows.filter((r) => r.group === "member").length,
    new_member: rows.filter((r) => r.group === "new_member").length,
    invitee: rows.filter((r) => r.group === "invitee").length,
  };
}

/** Give a member an exco role in their cell, or take it away. */
export async function setExco(tenantId: string, input: { personId: string; unitId: string; role: ExcoCode; on: boolean }) {
  const col = await scoped<ExcoDoc>(COLLECTIONS.excos, tenantId);
  if (input.on) {
    const has = await col.findOne({ personId: input.personId, role: input.role } as never);
    if (!has) await col.insert({ _id: randomUUID(), personId: input.personId, unitId: input.unitId, role: input.role });
  } else {
    await (await col.raw()).deleteOne({ tenantId, personId: input.personId, role: input.role } as never);
  }
}
