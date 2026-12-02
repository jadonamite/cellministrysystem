import type { Structure, StructureRow } from "./structure";
import type { PersonRow, Group } from "./people";
import { FS_CLASSES, addDays, lagosToday, lastWeekday, weekOf, type CellReport } from "./leader-reports";

/**
 * The dashboard's figures for one unit and everything under it. Attendance comes from e-register
 * dates; cell meetings and Tuesday prayer from the leaders' weekly reports; Foundation School from
 * what leaders set on each person.
 */

export type IconKey = "UserPlus" | "EnvelopeSimple" | "Briefcase" | "Church" | "HandsPraying" | "CalendarCheck" | "GraduationCap" | "TrendUp";

export interface ListPerson { name: string; cell: string | null; phone: string; meta: string }
export interface Detail {
  title: string;
  big: string;
  note: string;
  breakdownLabel: string;
  breakdown: { id: string; name: string; value: number; of?: number }[];
  lists: { label: string; people: ListPerson[]; total: number }[];
  peopleHref: string | null;
}
export interface Tile { key: string; label: string; value: string; unit: string; icon: IconKey; glass?: boolean; alert?: boolean; detail: Detail }
export interface Attention { unitId: string; name: string; why: string; fix: "leader" | "remind" | "divide"; leaderPhone: string | null; leaderName: string | null }

export interface DashData {
  unit: { id: string | null; name: string; level: string };
  hero: Record<Group, { n: number; delta: string }>;
  gauge: { pct: number; label: string };
  tabs: { key: "people" | "attendance" | "growth"; label: string; tiles: Tile[] }[];
  attention: Attention[];
  history: { date: string; n: number }[];
  reportCells: { id: string; name: string }[];
  week: string;
  reportedThisWeek: string[];
}

const fmtDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);
const change = (n: number, when: string) => (n === 0 ? `no change ${when}` : `${signed(n)} ${when}`);
const fmtLong = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
const LIST_CAP = 200;

export function buildDashboard(
  s: Structure,
  people: PersonRow[],
  reports: CellReport[],
  unitId: string | null,
  leaders: Map<string, { name: string; phone: string }>
): DashData {
  const rows = s.rows;
  const byId = new Map(rows.map((r) => [r.id, r]));
  const root = unitId ? byId.get(unitId) ?? null : null;

  // Which visible units sit under the chosen one (itself included).
  const kids = new Map<string, StructureRow[]>();
  for (const r of rows) if (r.parentId) kids.set(r.parentId, [...(kids.get(r.parentId) ?? []), r]);
  const below = (id: string) => {
    const out = new Set<string>();
    const stack = [id];
    while (stack.length) {
      const x = stack.pop()!;
      out.add(x);
      for (const k of kids.get(x) ?? []) stack.push(k.id);
    }
    return out;
  };
  const scope = root ? below(root.id) : new Set(rows.map((r) => r.id));
  // People not yet in any cell count towards the top of the tree, for the admin only.
  const isTop = !root || !root.parentId;
  const inScope = (p: PersonRow) => (p.unitId ? scope.has(p.unitId) : isTop && s.isAdmin);
  const ppl = people.filter(inScope);

  // Breakdown rows: the units directly under the chosen one (or the top units for the whole zone).
  // A chain of single units (one group, one chapter, one PCF) says nothing; break down at the first split.
  let children = (root ? kids.get(root.id) ?? [] : rows.filter((r) => !r.parentId || !byId.has(r.parentId))).filter((r) => r.kind === "cell");
  while (children.length === 1 && (kids.get(children[0].id) ?? []).some((k) => k.kind === "cell")) {
    children = (kids.get(children[0].id) ?? []).filter((k) => k.kind === "cell");
  }
  const childSets = children.map((c) => ({ c, set: below(c.id) }));
  const breakdown = (count: (p: PersonRow) => boolean, total?: (p: PersonRow) => boolean) =>
    childSets
      .map(({ c, set }) => {
        const mine = ppl.filter((p) => p.unitId && set.has(p.unitId));
        return { id: c.id, name: c.name, value: mine.filter(count).length, of: total ? mine.filter(total).length : undefined };
      })
      .sort((a, b) => b.value - a.value);

  const cellsIn = rows.filter((r) => scope.has(r.id) && r.kind === "cell" && !r.canAdd);
  const cellName = (id: string | null) => (id ? byId.get(id)?.name ?? null : null);
  const toList = (list: PersonRow[], meta: (p: PersonRow) => string) => ({
    people: list.slice(0, LIST_CAP).map((p) => ({ name: p.name, cell: cellName(p.unitId), phone: p.phone, meta: meta(p) })),
    total: list.length,
  });
  const href = (group: Group) => `/people?group=${group}${root ? `&unit=${root.id}` : ""}`;

  const today = lagosToday();
  const now = Date.parse(`${today}T12:00:00Z`);
  const members = ppl.filter((p) => p.group === "member");
  const newbies = ppl.filter((p) => p.group === "new_member");
  const invitees = ppl.filter((p) => p.group === "invitee");
  const attenders = [...members, ...newbies];
  const within = (iso: string | null, days: number) => Boolean(iso && now - Date.parse(iso) < days * 86_400_000);

  // Sunday and Wednesday from the register.
  const came = (d: string, t: "S" | "W") => (p: PersonRow) => p.dates.includes(`${d}${t}`);
  // On the day itself the register may not be marked yet; until it is, show the week before.
  const lastService = (weekday: number, t: "S" | "W") => {
    const d = lastWeekday(weekday, today);
    return d === today && !people.some(came(d, t)) ? addDays(d, -7) : d;
  };
  const sun = lastService(0, "S");
  const prevSun = addDays(sun, -7);
  const wed = lastService(3, "W");
  const prevWed = addDays(wed, -7);
  const sunCame = attenders.filter(came(sun, "S"));
  const sunPrev = attenders.filter(came(prevSun, "S")).length;
  const wedCame = attenders.filter(came(wed, "W"));
  const wedPrev = attenders.filter(came(prevWed, "W")).length;
  const membersCame = members.filter(came(sun, "S")).length;

  // Leader reports for this week and the last.
  const week = weekOf(today);
  const lastWeek = addDays(week, -7);
  const cellIds = new Set(cellsIn.map((c) => c.id));
  const rep = reports.filter((r) => cellIds.has(r.unitId));
  const thisWeek = rep.filter((r) => r.week === week);
  const prevWeek = rep.filter((r) => r.week === lastWeek);
  // The current week's meeting may not have happened yet, so "held" counts this week or last.
  const heldRecently = new Set(rep.filter((r) => r.held && (r.week === week || r.week === lastWeek)).map((r) => r.unitId));
  const tuesday = thisWeek.reduce((n, r) => n + (r.tuesday ?? 0), 0);
  const tuesdayPrev = prevWeek.reduce((n, r) => n + (r.tuesday ?? 0), 0);
  const tuesdayReported = thisWeek.filter((r) => r.tuesday !== null).length;

  const cellBreak = (val: (cellId: string) => number) =>
    childSets
      .map(({ c, set }) => ({ id: c.id, name: c.name, value: cellsIn.filter((x) => set.has(x.id)).reduce((n, x) => n + val(x.id), 0), of: cellsIn.filter((x) => set.has(x.id)).length }))
      .sort((a, b) => b.value - a.value);
  const cellList = (ids: StructureRow[], meta: (c: StructureRow) => string) => ({
    people: ids.slice(0, LIST_CAP).map((c) => ({ name: c.name, cell: null, phone: leaders.get(c.id)?.phone ?? "", meta: meta(c) })),
    total: ids.length,
  });

  const graduated = attenders.filter((p) => p.fsStage > FS_CLASSES);
  const inClass = attenders.filter((p) => p.fsStage > 0 && p.fsStage <= FS_CLASSES);
  const movedUp = members.filter((p) => p.movedUpRecently);
  const inDept = attenders.filter((p) => p.department);
  const scopeLabel = root?.name ?? "the zone";

  const tabs: DashData["tabs"] = [
    {
      key: "people",
      label: "People",
      tiles: [
        {
          key: "new", label: "New members", value: String(newbies.length), unit: `${newbies.filter((p) => within(p.joinedAt, 30)).length} this month`, icon: "UserPlus", glass: true,
          detail: { title: "New members", big: String(newbies.length), note: `Invited people who came, in ${scopeLabel}. They become members after 3 Sunday or Wednesday services.`, breakdownLabel: "By unit", breakdown: breakdown((p) => p.group === "new_member"), lists: [{ label: "New members", ...toList(newbies, (p) => (p.needsCell ? "Ready: needs a cell" : `${p.services} of 3 services`)) }], peopleHref: href("new_member") },
        },
        {
          key: "invitees", label: "Invitees", value: String(invitees.length), unit: "not come yet", icon: "EnvelopeSimple",
          detail: { title: "Invitees", big: String(invitees.length), note: "Reached out to and invited, not come yet.", breakdownLabel: "By unit", breakdown: breakdown((p) => p.group === "invitee"), lists: [{ label: "Invitees", ...toList(invitees, (p) => (p.invitedFor ? `For ${p.invitedFor}` : "")) }], peopleHref: href("invitee") },
        },
        {
          key: "dept", label: "In a department", value: String(inDept.length), unit: `of ${attenders.length}`, icon: "Briefcase",
          detail: { title: "In a department", big: String(inDept.length), note: "Members and new members serving in a department.", breakdownLabel: "By unit", breakdown: breakdown((p) => Boolean(p.department), (p) => p.group !== "invitee"), lists: [{ label: "Serving", ...toList(inDept, (p) => p.department ?? "") }, { label: "Not yet", ...toList(attenders.filter((p) => !p.department), () => "") }], peopleHref: href("member") },
        },
      ],
    },
    {
      key: "attendance",
      label: "Attendance",
      tiles: [
        {
          key: "sunday", label: "Last Sunday", value: String(sunCame.length), unit: change(sunCame.length - sunPrev, "on the week before"), icon: "Church", glass: true,
          detail: { title: `Sunday ${fmtLong(sun)}`, big: String(sunCame.length), note: `${signed(sunCame.length - sunPrev)} on ${fmtDay(prevSun)}. ${members.length ? Math.round((membersCame / members.length) * 100) : 0}% of members came.`, breakdownLabel: "By unit", breakdown: breakdown(came(sun, "S")), lists: [{ label: "Came", ...toList(sunCame, (p) => `${p.sundays} ${p.sundays === 1 ? "Sunday" : "Sundays"}`) }, { label: "Didn't come", ...toList(attenders.filter((p) => !came(sun, "S")(p)), (p) => (p.lastSeen ? `Last seen ${fmtDay(p.lastSeen.slice(0, 10))}` : "Not seen yet")) }], peopleHref: href("member") },
        },
        {
          key: "wednesday", label: "Last Wednesday", value: String(wedCame.length), unit: change(wedCame.length - wedPrev, "on the week before"), icon: "Church",
          detail: { title: `Wednesday ${fmtLong(wed)}`, big: String(wedCame.length), note: `${signed(wedCame.length - wedPrev)} on ${fmtDay(prevWed)}.`, breakdownLabel: "By unit", breakdown: breakdown(came(wed, "W")), lists: [{ label: "Came", ...toList(wedCame, (p) => `${p.wednesdays} ${p.wednesdays === 1 ? "Wednesday" : "Wednesdays"}`) }, { label: "Didn't come", ...toList(attenders.filter((p) => !came(wed, "W")(p)), () => "") }], peopleHref: href("member") },
        },
        {
          key: "tuesday", label: "Tuesday prayer", value: String(tuesday), unit: `${tuesdayReported} of ${cellsIn.length} cells reported`, icon: "HandsPraying", alert: tuesdayReported < cellsIn.length,
          detail: { title: "Tuesday prayer, this week", big: String(tuesday), note: `${signed(tuesday - tuesdayPrev)} on last week. Reported by cell leaders in their weekly report.`, breakdownLabel: "By unit", breakdown: cellBreak((id) => thisWeek.find((r) => r.unitId === id)?.tuesday ?? 0), lists: [{ label: "Not reported yet", ...cellList(cellsIn.filter((c) => !thisWeek.some((r) => r.unitId === c.id && r.tuesday !== null)), (c) => (leaders.get(c.id) ? `Leader: ${leaders.get(c.id)!.name}` : "No leader yet")) }], peopleHref: null },
        },
      ],
    },
    {
      key: "growth",
      label: "Growth",
      tiles: [
        {
          key: "meetings", label: "Cell meetings held", value: String(heldRecently.size), unit: `of ${cellsIn.length} cells`, icon: "CalendarCheck", glass: true, alert: heldRecently.size < cellsIn.length,
          detail: { title: "Cell meetings", big: `${heldRecently.size} of ${cellsIn.length}`, note: "Cells whose leader reported a meeting held this week or last.", breakdownLabel: "Held, by unit", breakdown: cellBreak((id) => (heldRecently.has(id) ? 1 : 0)), lists: [{ label: "Held", ...cellList(cellsIn.filter((c) => heldRecently.has(c.id)), (c) => { const r = rep.filter((x) => x.unitId === c.id && x.held).sort((a, b) => b.week.localeCompare(a.week))[0]; return r ? `${r.attended} came` : ""; }) }, { label: "Not reported", ...cellList(cellsIn.filter((c) => !heldRecently.has(c.id)), (c) => (leaders.get(c.id) ? `Leader: ${leaders.get(c.id)!.name}` : "No leader yet")) }], peopleHref: null },
        },
        {
          key: "fs", label: "Foundation School", value: String(graduated.length), unit: `graduated · ${inClass.length} in class`, icon: "GraduationCap",
          detail: { title: "Foundation School", big: String(graduated.length), note: `${inClass.length} in class now. Leaders set each person's class from People.`, breakdownLabel: "Graduated, by unit", breakdown: breakdown((p) => p.fsStage > FS_CLASSES), lists: [{ label: "In class", ...toList(inClass, (p) => `Class ${p.fsStage}`) }, { label: "Graduated", ...toList(graduated, () => "") }, { label: "Not started", ...toList(attenders.filter((p) => !p.fsStage), () => "") }], peopleHref: href("member") },
        },
        {
          key: "movedup", label: "Moved up this week", value: String(movedUp.length), unit: "became members", icon: "TrendUp",
          detail: { title: "Moved up this week", big: String(movedUp.length), note: "First-timers who reached 3 Sunday or Wednesday services and joined their cell as members.", breakdownLabel: "By unit", breakdown: breakdown((p) => p.movedUpRecently), lists: [{ label: "Moved up", ...toList(movedUp, (p) => `${p.services} ${p.services === 1 ? "service" : "services"}`) }, { label: "Ready, needs a cell", ...toList(newbies.filter((p) => p.needsCell), (p) => `${p.services} ${p.services === 1 ? "service" : "services"}`) }], peopleHref: href("member") },
        },
      ],
    },
  ];

  // Cells to look at.
  const attention: Attention[] = [];
  for (const c of cellsIn) {
    const leader = leaders.get(c.id) ?? null;
    const recent = rep.filter((r) => r.unitId === c.id).sort((a, b) => b.week.localeCompare(a.week)).slice(0, 4);
    if (!leader) attention.push({ unitId: c.id, name: c.name, why: "No leader yet", fix: "leader", leaderName: null, leaderPhone: null });
    else if (!heldRecently.has(c.id)) attention.push({ unitId: c.id, name: c.name, why: "No cell meeting reported for 2 weeks", fix: "remind", leaderName: leader.name, leaderPhone: leader.phone });
    if (recent.length === 4 && recent.every((r) => r.attended >= 50)) attention.push({ unitId: c.id, name: c.name, why: "50 or more at the last 4 meetings: ready to divide", fix: "divide", leaderName: leader?.name ?? null, leaderPhone: leader?.phone ?? null });
    else if (recent.some((r) => r.attended >= 45)) attention.push({ unitId: c.id, name: c.name, why: `${Math.max(...recent.map((r) => r.attended))} at a recent meeting: near division at 50`, fix: "divide", leaderName: leader?.name ?? null, leaderPhone: leader?.phone ?? null });
  }

  // Sunday history, oldest first.
  const history = Array.from({ length: 52 }, (_, i) => addDays(sun, -7 * (51 - i))).map((d) => ({ date: d, n: attenders.filter(came(d, "S")).length }));

  return {
    unit: { id: root?.id ?? null, name: root?.name ?? "Zone", level: root?.level ?? "Everything" },
    hero: {
      member: { n: members.length, delta: movedUp.length ? `+${movedUp.length} moved up this week` : "no change this week" },
      new_member: { n: newbies.length, delta: change(newbies.filter((p) => within(p.joinedAt, 7)).length, "this week") },
      invitee: { n: invitees.length, delta: "not come yet" },
    },
    gauge: { pct: members.length ? Math.round((membersCame / members.length) * 100) : 0, label: "of members came last Sunday" },
    tabs,
    attention,
    history,
    reportCells: cellsIn.map((c) => ({ id: c.id, name: c.name })),
    week,
    reportedThisWeek: thisWeek.map((r) => r.unitId),
  };
}
