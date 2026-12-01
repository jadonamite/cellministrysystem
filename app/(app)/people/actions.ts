"use server";

import { revalidatePath } from "next/cache";
import { getScope } from "@/lib/scope";
import { currentTenantId } from "@/lib/tenant";
import { setExco, EXCO_ROLES, type ExcoCode } from "@/lib/people";
import type { Result } from "@/lib/unit-actions";

/** Give a member an exco role in their cell. The admin, or any leader whose branch holds the cell. */
export async function setExcoAction(input: { personId: string; unitId: string; role: ExcoCode; on: boolean }): Promise<Result> {
  const scope = await getScope();
  if (!scope || (scope.session.role !== "admin" && scope.session.role !== "leader")) return { ok: false, error: "Sign in again." };
  if (!scope.allows(input.unitId)) return { ok: false, error: "That cell isn't in your branch." };
  if (!EXCO_ROLES.some((r) => r.code === input.role)) return { ok: false, error: "Pick a role." };
  const tenantId = (scope.session.role === "leader" ? scope.session.tenantId : null) ?? (await currentTenantId());
  if (!tenantId) return { ok: false, error: "No zone is set up yet." };
  await setExco(tenantId, input);
  revalidatePath("/people");
  revalidatePath("/teams", "layout");
  return { ok: true };
}
