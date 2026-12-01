import Link from "next/link";
import { Icon } from "@/components/icons";
import { PageHeader } from "@/components/shell/page-header";
import { Leaderboard } from "@/components/dashboard/leaderboard";
import { loadAppData } from "@/lib/page-data";

export const metadata = { title: "Hierarchy Tree · Cell Ministry System" };

export default async function TeamsPage() {
  const { rollup, teamColorOf } = await loadAppData();
  const teams = rollup
    .filter((r) => r.depth === 0)
    .sort((a, b) => b.reached - a.reached);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-[0.8125rem] text-label-2">
          <span>Structural Organization</span>
        </div>
        <h1 className="display text-[clamp(1.75rem,3.4vw,2.125rem)]">
          Ministry Hierarchy Tree
        </h1>
        <p className="text-[0.8125rem] text-label-2">
          Every ministry team's collation, senior cells, and cell unit coverage
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {teams.map((t, i) => {
          const color = teamColorOf[t.id];
          const coverage = t.total ? Math.round((t.reached / t.total) * 100) : 0;
          return (
            <Link
              key={t.id}
              href={`/teams/${t.id}`}
              className="group relative overflow-hidden rounded-3xl border border-border bg-card p-6 transition-all hover:-translate-y-0.5 hover:border-band/30"
            >
              <span
                className="absolute inset-x-0 top-0 h-1"
                style={{ background: color }}
              />
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2.5">
                  <span
                    className="size-2.5 rounded-full"
                    style={{ background: color }}
                  />
                  <span className="font-bold text-foreground">{t.name}</span>
                  <span className="text-label-3 text-xs font-bold">
                    #{i + 1}
                  </span>
                </span>
                <Icon name="arrow-up-right" className="text-label-3 size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
              <div className="mt-4 flex items-end justify-between">
                <div>
                  <p className="text-3xl leading-none font-extrabold text-foreground tabular-nums">
                    {t.total.toLocaleString()}
                  </p>
                  <p className="text-label-2 mt-1 text-xs">
                    collated · {t.reached.toLocaleString()} reached
                  </p>
                </div>
                <p className="text-sm font-bold tabular-nums" style={{ color }}>
                  {coverage}%
                </p>
              </div>
              <div className="bg-muted mt-3 h-2 w-full overflow-hidden rounded-full">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${coverage}%`, background: color }}
                />
              </div>
            </Link>
          );
        })}
      </div>

      <Leaderboard rows={rollup} teamColorOf={teamColorOf} title="Full Ministry Standings" />
    </div>
  );
}
