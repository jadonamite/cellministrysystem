import Link from "next/link";
import { PageHeader } from "@/components/shell/page-header";
import { StructureTree } from "@/components/structure/structure-tree";
import { loadStructure } from "@/lib/structure";

export const metadata = { title: "Hierarchy Tree · Cell Ministry" };

export default async function TreePage() {
  const s = await loadStructure();
  const cells = s.rows.filter((r) => r.kind === "cell").length;
  const departments = s.rows.length - cells;
  const levelLine = s.levels.map((l) => l.name).join(" > ");

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title="Hierarchy Tree"
        subtitle={
          s.rows.length
            ? `${cells} unit${cells === 1 ? "" : "s"}${departments ? ` and ${departments} department${departments === 1 ? "" : "s"}` : ""}${s.isAdmin ? "" : " in your branch"}`
            : undefined
        }
      />

      {s.isAdmin && s.levels.length > 0 && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.8125rem] text-label-2">
          <span>{levelLine}</span>
          <Link href="/settings#levels" className="inline-flex min-h-11 items-center font-medium text-foreground underline-offset-4 hover:underline">
            Change the levels
          </Link>
        </p>
      )}

      {s.rows.length ? (
        <StructureTree rows={s.rows} levels={s.levels.map(({ id, name, rank }) => ({ id, name, rank }))} />
      ) : (
        <div className="grid justify-items-center gap-2 rounded-3xl bg-card px-6 py-12 text-center">
          <p className="text-[1.1875rem] font-semibold">No structure yet</p>
          <p className="max-w-[36ch] text-[0.875rem] text-label-2">
            {s.tenantId
              ? "Units appear here once the top of the tree is set up."
              : "Connect the database to set up the zone and its structure."}
          </p>
        </div>
      )}
    </div>
  );
}
