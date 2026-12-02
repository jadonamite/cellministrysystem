"use server";

import { revalidatePath } from "next/cache";
import { getScope } from "@/lib/scope";
import { currentTenantId } from "@/lib/tenant";
import { getGroups, getLevels } from "@/lib/groups";
import { addLeader, removeLeader, listLeaders } from "@/lib/leaders";
import { archiveUnit, createUnit, promoteUnit, renameUnit, setUnitPhoto, type Result } from "@/lib/unit-actions";
import { gallerySources } from "@/lib/gallery-source";
import type { UnitKind } from "@/lib/types";

/**
 * Structure edits. The admin may change anything; a leader may change only what sits beneath the unit
 * they lead, never their own unit or anything beside it. A cell is at the bottom, so its leader can
 * add nothing until the cell is promoted.
 */
async function manager(): Promise<
  { ok: true; tenantId: string; root: string | null; name: string; below(id: string): boolean } | { ok: false; error: string }
> {
  const scope = await getScope();
  if (!scope) return { ok: false, error: "Sign in again." };
  const tenantId = (scope.session.role === "leader" ? scope.session.tenantId : null) ?? (await currentTenantId());
  if (!tenantId) return { ok: false, error: "No zone is set up yet." };
  if (scope.isAdmin) return { ok: true, tenantId, root: null, name: "Admin", below: () => true };
  if (scope.session.role !== "leader") return { ok: false, error: "Only leaders and the admin can change the structure." };
  const root = scope.rootUnitId!;
  return { ok: true, tenantId, root, name: scope.session.name, below: (id) => id !== root && scope.allows(id) };
}

const done = (r: Result): Result => {
  if (r.ok) revalidatePath("/teams", "layout");
  return r;
};

export async function addUnitAction(input: { parentId: string; name: string; levelId: string; kind: UnitKind }): Promise<Result> {
  const m = await manager();
  if (!m.ok) return m;
  // A leader may add directly under their own unit, or anywhere beneath it.
  if (m.root !== null && input.parentId !== m.root && !m.below(input.parentId)) {
    return { ok: false, error: "You can only add units inside your own branch." };
  }
  return done(await createUnit(m.tenantId, input));
}

export async function setUnitPhotoAction(id: string, photo: string | null): Promise<Result> {
  const m = await manager();
  if (!m.ok) return m;
  // Leaders may dress their own unit as well as the ones under it.
  if (m.root !== id && !m.below(id)) return { ok: false, error: "You can change photos only in your own branch." };
  if (photo !== null && !(await gallerySources()).some((p) => p.src === photo)) return { ok: false, error: "Pick a photo from the gallery." };
  return done(await setUnitPhoto(m.tenantId, id, photo));
}

export async function renameUnitAction(id: string, name: string): Promise<Result> {
  const m = await manager();
  if (!m.ok) return m;
  if (!m.below(id)) return { ok: false, error: "You can rename only the units under you." };
  return done(await renameUnit(m.tenantId, id, name));
}

export async function promoteUnitAction(id: string, toLevelId: string): Promise<Result> {
  const m = await manager();
  if (!m.ok) return m;
  if (!m.below(id)) return { ok: false, error: "A unit is promoted by the leader above it." };
  if (m.root !== null) {
    // A leader can't lift a unit to their own level or above it.
    const [groups, levels] = await Promise.all([getGroups(m.tenantId), getLevels(m.tenantId)]);
    const mine = groups.find((g) => g._id === m.root);
    const target = levels.find((l) => l.id === toLevelId);
    if (!mine || !target || target.rank <= mine.levelRank) {
      return { ok: false, error: "Only someone higher up can promote a unit to that level." };
    }
  }
  return done(await promoteUnit(m.tenantId, { unitId: id, toLevelId, absorb: [], confirmedBy: m.name }));
}

export async function archiveUnitAction(id: string): Promise<Result> {
  const m = await manager();
  if (!m.ok) return m;
  if (!m.below(id)) return { ok: false, error: "You can remove only the units under you." };
  return done(await archiveUnit(m.tenantId, id));
}

export async function addLeaderAction(input: { unitId: string; name: string; phone: string; secret: string }): Promise<Result> {
  const m = await manager();
  if (!m.ok) return m;
  if (!m.below(input.unitId)) return { ok: false, error: "You can set leaders only for the units under you." };
  const r = await addLeader(m.tenantId, input);
  if (r.ok) revalidatePath("/", "layout");
  return r.ok ? { ok: true } : r;
}

export async function removeLeaderAction(id: string): Promise<Result> {
  const m = await manager();
  if (!m.ok) return m;
  const row = (await listLeaders(m.tenantId)).find((l) => l._id === id);
  if (!row) return { ok: false, error: "That leader was already removed." };
  if (!m.below(row.unitId)) return { ok: false, error: "You can remove only the leaders under you." };
  await removeLeader(m.tenantId, id);
  revalidatePath("/", "layout");
  return { ok: true };
}
