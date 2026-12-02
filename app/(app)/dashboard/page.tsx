import { OverviewView } from "@/components/overview/overview-view";
import "@/components/overview/overview.css";
import { loadStructure } from "@/lib/structure";
import { loadPeople } from "@/lib/people";
import { addDays, lagosToday, loadReports, weekOf } from "@/lib/leader-reports";
import { buildDashboard } from "@/lib/reports";
import { cookies } from "next/headers";
import { getSession } from "@/lib/auth";

export const metadata = { title: "Overview · Cell Ministry" };

// The overview for whatever the signed-in person leads; the admin can switch to any unit.
export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ unit?: string }> }) {
  const { unit } = await searchParams;
  const s = await loadStructure();
  const top = s.rootId ?? s.rows.find((r) => r.depth === 0)?.id ?? null;
  const unitId = unit && s.rows.some((r) => r.id === unit) ? unit : top;
  const [people, reports] = await Promise.all([
    loadPeople(s),
    s.tenantId ? loadReports(s.tenantId, addDays(weekOf(lagosToday()), -7 * 8)) : [],
  ]);
  const leaders = new Map(s.leaders.map((l) => [l.unitId, { name: l.name, phone: l.phone }]));
  const data = buildDashboard(s, people, reports, unitId, leaders);
  const units = s.rows.filter((r) => r.kind === "cell").map((r) => ({ id: r.id, name: r.name, level: r.level, depth: r.depth }));

  // "Good evening, Grace": the time of day in Lagos and the signed-in person's name.
  const [session, store] = await Promise.all([getSession(), cookies()]);
  const name = session?.role === "leader" || session?.role === "caller" ? session.name : (store.get("admin_name")?.value ?? "Admin");
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", hour: "numeric", hour12: false }).format(new Date()));
  const greeting = `Good ${hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening"}, ${name?.split(" ")[0] ?? "Admin"}`;

  return (
    <OverviewView data={data} units={units} canPick={units.length > 1} greeting={greeting} />
  );
}
