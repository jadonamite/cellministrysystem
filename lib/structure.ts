import { getScope } from "./scope";
import { currentTenantId } from "./tenant";
import { getGroups, getLevels } from "./groups";
import { listLeaders, type LeaderRow } from "./leaders";
import { ancestryMap, buildTree, subtree } from "./units";
import { creatableBelow, ordered } from "./levels";
import type { ApiGroup, GroupNode, Level } from "./types";

/** One row of the structure view, flattened in tree order. */
export interface StructureRow {
  id: string;
  name: string;
  level: string;
  levelRank: number;
  kind: "cell" | "department";
  parentId: string | null;
  depth: number;
  childCount: number;
  leader: string | null;
  /** levels this row's manager may create directly beneath it */
  canAdd: boolean;
}

export interface Structure {
  tenantId: string | null;
  isAdmin: boolean;
  /** the unit a leader is bound to; null for the admin */
  rootId: string | null;
  levels: Level[];
  rows: StructureRow[];
  groups: ApiGroup[];
  leaders: LeaderRow[];
}

/** The structure the signed-in person may see and manage, ready to render. Server-only. */
export async function loadStructure(): Promise<Structure> {
  const scope = await getScope();
  const tenantId =
    (scope?.session.role === "leader" ? scope.session.tenantId : null) ?? (await currentTenantId());
  const empty: Structure = { tenantId, isAdmin: Boolean(scope?.isAdmin), rootId: null, levels: [], rows: [], groups: [], leaders: [] };
  if (!scope || !tenantId) return empty;

  const [all, levels, leaders] = await Promise.all([getGroups(tenantId), getLevels(tenantId), listLeaders(tenantId)]);
  const rootId = scope.isAdmin ? null : scope.rootUnitId;
  const visible = rootId ? subtree(all, rootId) : all;
  const forest = buildTree(visible);
  const leaderOf = new Map(leaders.map((l) => [l.unitId, l.name]));

  const rows: StructureRow[] = [];
  const walk = (n: GroupNode, depth: number) => {
    rows.push({
      id: n._id,
      name: n.name,
      level: n.kind === "department" ? "Department" : n.level,
      levelRank: n.levelRank,
      kind: n.kind,
      parentId: n.parentId,
      depth,
      childCount: n.children.length,
      leader: leaderOf.get(n._id) ?? null,
      canAdd: n.kind !== "department" && creatableBelow(levels, n.levelRank).length > 0,
    });
    // cells first, departments after, each by name
    [...n.children].sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === "department" ? 1 : -1)).forEach((c) => walk(c, depth + 1));
  };
  forest.forEach((r) => walk(r, 0));

  const visibleIds = new Set(visible.map((g) => g._id));
  return {
    tenantId,
    isAdmin: scope.isAdmin,
    rootId,
    levels: ordered(levels),
    rows,
    groups: visible,
    leaders: leaders.filter((l) => visibleIds.has(l.unitId)),
  };
}

/** The chain from the top of the tree down to a unit, for breadcrumbs. */
export async function chainOf(tenantId: string, unitId: string): Promise<ApiGroup[]> {
  const all = await getGroups(tenantId);
  return [...(ancestryMap(all).get(unitId) ?? [])].reverse();
}
