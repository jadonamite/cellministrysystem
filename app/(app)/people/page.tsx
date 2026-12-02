import { PageHeader } from "@/components/shell/page-header";
import { PeopleView } from "@/components/people/people-view";
import { loadStructure } from "@/lib/structure";
import { loadPeople, MEMBER_AFTER } from "@/lib/people";
import { outreachWired } from "@/lib/outreach-api";

export const metadata = { title: "People · Cell Ministry" };

// Members, new members and invitees for everything the signed-in person leads.
export default async function PeoplePage({ searchParams }: { searchParams: Promise<{ unit?: string; group?: string }> }) {
  const { unit, group } = await searchParams;
  const s = await loadStructure();
  const people = await loadPeople(s);
  const root = s.rootId ? s.rows.find((r) => r.id === s.rootId) : null;
  const units = s.rows.filter((r) => r.kind === "cell").map((r) => ({ id: r.id, name: r.name, parentId: r.parentId, depth: r.depth, level: r.level }));

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader title={root ? root.name : "People"} subtitle={root ? `People in ${root.name}` : "Everyone in every cell"} />
      {!outreachWired() ? (
        <p className="rounded-3xl bg-card px-6 py-6 text-[0.875rem] text-label-2">Connect E-Register to see people here.</p>
      ) : (
        <PeopleView
          rows={people}
          units={units}
          isAdmin={s.isAdmin}
          memberAfter={MEMBER_AFTER}
          initialUnit={unit && s.rows.some((r) => r.id === unit) ? unit : "all"}
          initialGroup={group === "new_member" || group === "invitee" ? group : "member"}
          scopeName={root?.name ?? "Zone"}
        />
      )}
    </div>
  );
}
