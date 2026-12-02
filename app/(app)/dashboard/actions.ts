"use server";

import { revalidatePath } from "next/cache";
import { getScope } from "@/lib/scope";
import { currentTenantId } from "@/lib/tenant";
import { getGroups, getLevels } from "@/lib/groups";
import { FS_CLASSES, MEETINGS, fileReport, lagosToday, setFoundation, weekOf, type MeetingCode } from "@/lib/leader-reports";
import type { Result } from "@/lib/unit-actions";

async function who() {
  const scope = await getScope();
  if (!scope || (scope.session.role !== "admin" && scope.session.role !== "leader")) return null;
  const tenantId = (scope.session.role === "leader" ? scope.session.tenantId : null) ?? (await currentTenantId());
  if (!tenantId) return null;
  const name = scope.session.role === "leader" ? scope.session.name : "Admin";
  return { scope, tenantId, name };
}

/** A cell's weekly report: was the meeting held, which one, how many came, and Tuesday prayer. */
export async function fileReportAction(input: {
  unitId: string;
  held: boolean;
  meeting: MeetingCode | null;
  attended: number;
  tuesday: number | null;
}): Promise<Result> {
  const w = await who();
  if (!w) return { ok: false, error: "Sign in again." };
  if (!w.scope.allows(input.unitId)) return { ok: false, error: "That cell isn't in your branch." };
  const [groups, levels] = await Promise.all([getGroups(w.tenantId), getLevels(w.tenantId)]);
  const unit = groups.find((g) => g._id === input.unitId);
  const bottom = Math.max(...levels.map((l) => l.rank));
  if (!unit || unit.kind !== "cell" || unit.levelRank !== bottom) return { ok: false, error: "Reports are filed for cells." };
  if (input.held && !MEETINGS.some((m) => m.code === input.meeting)) return { ok: false, error: "Pick which meeting it was." };
  const n = (v: number | null) => (v === null ? null : Math.max(0, Math.min(500, Math.round(v))));
  await fileReport(w.tenantId, {
    unitId: input.unitId,
    week: weekOf(lagosToday()),
    held: input.held,
    meeting: input.held ? input.meeting : null,
    attended: input.held ? (n(input.attended) ?? 0) : 0,
    tuesday: n(input.tuesday),
    filedBy: w.name,
  });
  revalidatePath("/dashboard");
  return { ok: true };
}

/** Set where someone is in Foundation School: 0 not started, 1-7 a class, 8 graduated. */
export async function setFoundationAction(input: { personId: string; unitId: string | null; stage: number }): Promise<Result> {
  const w = await who();
  if (!w) return { ok: false, error: "Sign in again." };
  if (input.unitId ? !w.scope.allows(input.unitId) : !w.scope.isAdmin) return { ok: false, error: "That person isn't in your branch." };
  if (!Number.isInteger(input.stage) || input.stage < 0 || input.stage > FS_CLASSES + 1) return { ok: false, error: "Pick a class." };
  await setFoundation(w.tenantId, input.personId, input.stage);
  revalidatePath("/dashboard");
  revalidatePath("/people");
  return { ok: true };
}
