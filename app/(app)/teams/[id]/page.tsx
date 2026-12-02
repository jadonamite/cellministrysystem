import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icons";
import { UnitTools } from "@/components/structure/unit-tools";
import { LeaderPanel } from "@/components/structure/leader-panel";
import { UnitCover } from "@/components/structure/unit-cover";
import { gallerySources } from "@/lib/gallery-source";
import { getUnits } from "@/lib/groups";
import { chainOf, loadStructure } from "@/lib/structure";
import { counts, loadPeople } from "@/lib/people";
import { subtree } from "@/lib/units";
import { credentialForUnit } from "@/lib/leaders";
import { creatableBelow } from "@/lib/levels";
import { slugify } from "@/lib/slug";
import { cn } from "@/lib/utils";

export const metadata = { title: "Unit · Cell Ministry" };

// A unit's own page. Its name tops the page; under it sit its leader, the units it holds, and the
// tools for whoever manages it.
export default async function UnitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await loadStructure();
  const row = s.rows.find((r) => r.id === id);
  if (!row || !s.tenantId) notFound();

  const [chain, credential, people, units, photos] = await Promise.all([
    chainOf(s.tenantId, id), credentialForUnit(s.tenantId, id), loadPeople(s), getUnits(s.tenantId), gallerySources(),
  ]);
  const photo = units.find((u) => u._id === id)?.photo ?? null;
  const branch = new Set(subtree(s.groups, id).map((g) => g._id));
  const mine = people.filter((p) => p.unitId && branch.has(p.unitId));
  const n = counts(mine);
  const excos = mine.filter((p) => p.group === "member" && p.roles.length > 0 && p.unitId === id);
  const children = s.rows.filter((r) => r.parentId === id);
  const leader = s.leaders.find((l) => l.unitId === id) ?? null;
  const levels = s.levels.map(({ id, name, rank }) => ({ id, name, rank }));

  // Managers sit above a unit: the admin, or a leader whose branch contains it. A leader's own unit is
  // theirs to add under, not to rename, promote or remove.
  const isOwn = s.rootId === id;
  const canEdit = s.isAdmin || !isOwn;
  const myRank = s.rootId ? (s.rows.find((r) => r.id === s.rootId)?.levelRank ?? 0) : -1;
  const promoteTo = s.levels
    .filter((l) => l.rank < row.levelRank && l.rank > myRank)
    .sort((a, b) => b.rank - a.rank)
    .map(({ id, name, rank }) => ({ id, name, rank }));
  const canAdd = row.kind === "cell" && creatableBelow(s.levels, row.levelRank).length > 0;
  const parents = chain.slice(0, -1).filter((g) => s.isAdmin || s.rows.some((r) => r.id === g._id));

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <header className="grid gap-3">
        {parents.length > 0 && (
          <nav aria-label="Where this sits" className="flex flex-wrap items-center gap-1 text-[0.8125rem] text-label-2">
            {parents.map((g) => (
              <span key={g._id} className="flex items-center gap-1">
                <Link href={`/teams/${g._id}`} className="inline-flex min-h-11 items-center underline-offset-4 hover:text-foreground hover:underline">
                  {g.name}
                </Link>
                <Icon name="chevron-right" className="size-3" />
              </span>
            ))}
          </nav>
        )}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="grid gap-2">
            <h1 className="display text-[clamp(2rem,5vw,2.75rem)] break-words">{row.name}</h1>
            <p className="text-[0.875rem] text-label-2">
              {row.level}
              {isOwn && " · you lead this"}
            </p>
          </div>
        </div>
        <UnitCover unitId={row.id} name={row.name} photo={photo} photos={photos} canEdit={s.isAdmin || isOwn || canEdit} />
        <UnitTools
          unit={{ id: row.id, name: row.name, level: row.level, levelRank: row.levelRank, kind: row.kind, parentId: row.parentId }}
          levels={levels}
          canAdd={canAdd}
          canEdit={canEdit}
          promoteTo={promoteTo}
        />
      </header>

      {row.kind === "cell" && (
        <section aria-label="People" className="grid grid-cols-3 gap-2">
          {([
            ["member", "Members", n.member],
            ["new_member", "New members", n.new_member],
            ["invitee", "Invitees", n.invitee],
          ] as const).map(([g, label, v]) => (
            <Link key={g} href={`/people?unit=${id}&group=${g}`} className="grid min-h-11 gap-1 rounded-3xl bg-card px-4 py-4 hover:bg-muted">
              <span className="display text-[clamp(1.5rem,4vw,2.25rem)] leading-none tabular-nums">{v}</span>
              <span className="text-[0.8125rem] font-medium text-label-2">{label}</span>
            </Link>
          ))}
        </section>
      )}

      {excos.length > 0 && (
        <section className="grid gap-3 rounded-3xl bg-card p-6 sm:p-6" aria-labelledby="excos-h">
          <h2 id="excos-h" className="text-[0.8125rem] font-medium text-label-2">Excos</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {excos.map((p) => (
              <li key={p.id} className="text-[0.9375rem]">
                <span className="font-semibold">{p.name}</span> <span className="text-label-2">· {p.roles.join(", ")}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <LeaderPanel
        unit={{ id: row.id, name: row.name }}
        leader={leader ? { id: leader._id, name: leader.name, phone: leader.phone } : null}
        credential={credential}
        canEdit={canEdit}
        signInPath={leader ? `/l/${slugify(leader.name)}` : null}
      />

      {(children.length > 0 || canAdd) && (
        <section className="grid gap-3" aria-labelledby="under-h">
          <h2 id="under-h" className="text-[0.8125rem] font-medium text-label-2">
            Under {row.name}
          </h2>
          {children.length ? (
            <ul className="divide-y divide-border overflow-hidden rounded-3xl bg-card">
              {children.map((c) => (
                <li key={c.id}>
                  <Link href={`/teams/${c.id}`} className="flex min-h-14 items-center gap-3 px-6 py-3 hover:bg-muted">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[0.9375rem] font-semibold">{c.name}</span>
                      <span className="block truncate text-[0.75rem] text-label-2">
                        {c.leader ? `Led by ${c.leader}` : "No leader yet"}
                        {c.childCount > 0 && ` · ${c.childCount} under it`}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-3 py-1 text-[0.6875rem] font-semibold",
                        c.kind === "department" ? "bg-gold/20" : "bg-muted text-label-2"
                      )}
                    >
                      {c.level}
                    </span>
                    <Icon name="chevron-right" className="size-4 shrink-0 text-label-3" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-3xl bg-card px-6 py-6 text-[0.875rem] text-label-2">
              Nothing under {row.name} yet. Use Add under {row.name} to register a cell or a department.
            </p>
          )}
        </section>
      )}

      {row.kind === "cell" && !canAdd && (
        <p className="text-[0.8125rem] text-label-2">
          A {row.level.toLowerCase()} is the bottom of the tree. It can start new cells once it is promoted.
        </p>
      )}
    </div>
  );
}
