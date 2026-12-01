import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { currentTenantId } from "@/lib/tenant";
import { getGroups, getLevels, getUnits } from "@/lib/groups";
import { ancestryMap } from "@/lib/units";
import { ordered } from "@/lib/levels";

export const dynamic = "force-dynamic";

function keyOk(req: Request): boolean {
  const want = process.env.STRUCTURE_API_KEY;
  const got = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!want || got.length !== want.length) return false;
  return timingSafeEqual(Buffer.from(got), Buffer.from(want));
}

/**
 * The structure, for e-register. Cell Ministry owns the tree; e-register reads it from here instead of
 * keeping its own copy. Each unit carries its chain of names from the top down, keyed by level name.
 * `ref` is the id e-register knows the unit by: its old id for imported units, else the id here.
 */
export async function GET(req: Request) {
  if (!keyOk(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = await currentTenantId();
  if (!tenantId) return NextResponse.json({ levels: [], units: [] });

  const [levels, groups, units] = await Promise.all([getLevels(tenantId), getGroups(tenantId), getUnits(tenantId)]);
  const chains = ancestryMap(groups);
  // Units imported from e-register keep their old id as `ref`, so records there that point at them still match.
  const extra = new Map(units.map((u) => [u._id, u as typeof u & { sourceId?: string; code?: string | null }]));
  const ref = (id: string | null) => (id ? (extra.get(id)?.sourceId ?? id) : null);
  return NextResponse.json({
    levels: ordered(levels).map(({ id, name, rank, optional }) => ({ id, name, rank, optional })),
    units: groups.map((g) => ({
      id: g._id,
      ref: ref(g._id),
      parentRef: ref(g.parentId),
      code: extra.get(g._id)?.code ?? null,
      name: g.name,
      level: g.level,
      levelRank: g.levelRank,
      kind: g.kind,
      parentId: g.parentId,
      chain: Object.fromEntries([...(chains.get(g._id) ?? [])].reverse().map((a) => [a.level, a.name])),
    })),
  });
}
