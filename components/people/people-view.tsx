"use client";

import { useMemo, useState, useTransition } from "react";
import { Icon } from "@/components/icons";
import { SelectMenu } from "@/components/ui/kit/SelectMenu";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { PillButton } from "@/components/ui/kit/PillButton";
import { useStatus } from "@/components/status/status-popup";
import { setExcoAction } from "@/app/(app)/people/actions";
import { setFoundationAction } from "@/app/(app)/dashboard/actions";
import type { ExcoCode, Group, PersonRow } from "@/lib/people";
import { cn } from "@/lib/utils";

type UnitOpt = { id: string; name: string; parentId: string | null; depth: number; level: string };

const GROUPS: { value: Group; label: string; hint: string }[] = [
  { value: "member", label: "Members", hint: "Verified in a cell, excos and leaders included" },
  { value: "new_member", label: "New members", hint: "Invited, and they came" },
  { value: "invitee", label: "Invitees", hint: "Reached out to, not come yet" },
];

const EXCOS: { code: ExcoCode; label: string }[] = [
  { code: "CL", label: "Cell Leader" },
  { code: "ACL", label: "Assistant Cell Leader" },
  { code: "BST", label: "Bible Study Teacher" },
  { code: "CS", label: "Cell Secretary" },
  { code: "CFC", label: "Cell Follow-up Coordinator" },
];

const csvCell = (v: string | number | null) => {
  const s = v === null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/**
 * The three groups side by side: pick a group, narrow to a unit (its whole branch), search by name or
 * phone, and download exactly what is showing as a CSV.
 */
export function PeopleView({
  rows,
  units,
  isAdmin,
  memberAfter,
  initialUnit,
  initialGroup,
  scopeName,
}: {
  rows: PersonRow[];
  units: UnitOpt[];
  isAdmin: boolean;
  memberAfter: number;
  initialUnit: string;
  initialGroup: Group;
  scopeName: string;
}) {
  const [group, setGroup] = useState<Group>(initialGroup);
  const [unit, setUnit] = useState(initialUnit);
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<PersonRow | null>(null);

  const inUnit = useMemo(() => {
    if (unit === "all") return null;
    if (unit === "none") return new Set<string>();
    const kids = new Map<string, string[]>();
    for (const u of units) if (u.parentId) kids.set(u.parentId, [...(kids.get(u.parentId) ?? []), u.id]);
    const out = new Set<string>();
    const stack = [unit];
    while (stack.length) {
      const id = stack.pop()!;
      out.add(id);
      stack.push(...(kids.get(id) ?? []));
    }
    return out;
  }, [unit, units]);

  const scoped = rows.filter((r) => (unit === "none" ? !r.unitId : !inUnit || (r.unitId !== null && inUnit.has(r.unitId))));
  const n = { member: 0, new_member: 0, invitee: 0 };
  for (const r of scoped) n[r.group]++;
  const needle = q.trim().toLowerCase();
  const shown = scoped.filter((r) => r.group === group && (!needle || r.name.toLowerCase().includes(needle) || r.phone.includes(needle)));
  const unitName = unit === "all" ? scopeName : unit === "none" ? "Not in a cell" : (units.find((u) => u.id === unit)?.name ?? scopeName);

  function download() {
    const head = ["Name", "Phone", "Group", "Cell", "Roles", "Department", "Sundays", "Wednesdays", "Last seen", "Invited for"];
    const label = GROUPS.find((g) => g.value === group)!.label;
    const lines = shown.map((r) =>
      [r.name, r.phone, label, r.unitName, r.roles.join("; "), r.department, r.sundays, r.wednesdays, r.lastSeen?.slice(0, 10) ?? null, r.invitedFor].map(csvCell).join(",")
    );
    const blob = new Blob([[head.join(","), ...lines].join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${unitName} ${label}.csv`.replace(/[^\w .-]/g, "");
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const options = [
    { value: "all", label: `All of ${scopeName}` },
    ...units.map((u, i) => ({ value: u.id, label: `${"  ".repeat(u.depth)}${u.name}`, hint: u.level, dividerBefore: i === 0 })),
    ...(isAdmin ? [{ value: "none", label: "Not in a cell yet", dividerBefore: true }] : []),
  ];

  return (
    <div className="space-y-6">
      <div role="tablist" aria-label="Group" className="grid grid-cols-3 gap-2">
        {GROUPS.map((g) => (
          <button
            key={g.value}
            role="tab"
            aria-selected={group === g.value}
            onClick={() => setGroup(g.value)}
            className={cn(
              "grid min-h-11 gap-1 rounded-3xl px-4 py-3 text-left transition-colors",
              group === g.value ? "bg-primary text-primary-foreground" : "bg-card hover:bg-muted"
            )}
          >
            <span className="display text-[clamp(1.5rem,4vw,2.25rem)] leading-none tabular-nums">{n[g.value]}</span>
            <span className="text-[0.875rem] font-semibold">{g.label}</span>
            <span className={cn("hidden text-[0.75rem] sm:block", group === g.value ? "opacity-70" : "text-label-2")}>{g.hint}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-[14rem] flex-1 sm:max-w-[20rem]">
          <SelectMenu label="Unit" value={unit} onChange={setUnit} options={options} />
        </div>
        <label className="relative min-w-[12rem] flex-1">
          <span className="sr-only">Search by name or phone</span>
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-label-3" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Name or phone"
            className="h-12 w-full rounded-full border border-input bg-card pr-4 pl-12 text-[0.9375rem] outline-none placeholder:text-label-3 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
          />
        </label>
        <button
          type="button"
          onClick={download}
          disabled={shown.length === 0}
          className="inline-flex min-h-12 items-center gap-2 rounded-full border border-border px-4 text-[0.875rem] font-medium hover:border-label-3 disabled:opacity-45"
        >
          <Icon name="download" className="size-4" /> CSV
        </button>
      </div>

      {shown.length === 0 ? (
        <p className="rounded-3xl bg-card px-6 py-8 text-center text-[0.875rem] text-label-2">
          {needle ? "Nobody matches that search." : `No ${GROUPS.find((g) => g.value === group)!.label.toLowerCase()} in ${unitName}.`}
        </p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-3xl bg-card">
          {shown.slice(0, 400).map((r) => {
            const tags = (
              <>
              {r.roles.map((x) => <Badge key={x} tone="gold">{x}</Badge>)}
              {r.department && <Badge>{r.department}</Badge>}
              {r.needsCell && <Badge tone="red">Ready: needs a cell</Badge>}
              {r.group === "new_member" && !r.needsCell && r.source === "register" && (
                <Badge>{Math.max(memberAfter - r.services, 0)} more to member</Badge>
              )}
              {r.movedUpRecently && <Badge tone="gold">Moved up this week</Badge>}
              {r.fsStage > 7 ? <Badge tone="gold">Foundation School graduate</Badge> : r.fsStage > 0 ? <Badge>Foundation School class {r.fsStage}</Badge> : null}
              </>
            );
            return (
            <li key={r.id} className="flex items-center gap-3 px-4 py-3 sm:px-6">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.9375rem] font-semibold">{r.name}</span>
                <span className="block truncate text-[0.75rem] text-label-2 tabular-nums">
                  {r.phone}
                  {r.unitName ? ` · ${r.unitName}` : r.group !== "invitee" ? " · no cell yet" : ""}
                  {r.group !== "invitee" && ` · ${r.sundays} Sun, ${r.wednesdays} Wed`}
                  {r.group === "invitee" && r.invitedFor && ` · invited for ${r.invitedFor}`}
                </span>
                <span className="mt-2 flex flex-wrap items-center gap-2 empty:hidden sm:mt-0 sm:hidden">
                  {tags}
                </span>
              </span>
              <span className="hidden flex-wrap items-center justify-end gap-2 sm:flex">
                {tags}
              </span>
              {r.group !== "invitee" && r.source === "register" && (r.unitId || isAdmin) && (
                <button
                    type="button"
                    onClick={() => setEditing(r)}
                    aria-label={`Roles and Foundation School for ${r.name}`}
                    className="grid size-11 place-items-center rounded-full text-label-2 hover:bg-muted hover:text-foreground"
                  >
                    <Icon name="edit" className="size-4" />
                  </button>
                )}
            </li>
            );
          })}
          {shown.length > 400 && (
            <li className="px-6 py-3 text-[0.8125rem] text-label-2">Showing 400 of {shown.length}. Narrow by unit or search, or download the CSV for all.</li>
          )}
        </ul>
      )}
      {editing && <RolesDialog person={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function Badge({ children, tone }: { children: React.ReactNode; tone?: "gold" | "red" }) {
  return (
    <span
      className={cn(
        "rounded-full px-3 py-1 text-[0.6875rem] font-semibold",
        tone === "gold" ? "bg-gold/25" : tone === "red" ? "bg-destructive/12 text-destructive" : "bg-muted text-label-2"
      )}
    >
      {children}
    </span>
  );
}

const FS_OPTIONS = [
  { value: "0", label: "Not started" },
  ...[1, 2, 3, 4, 5, 6, 7].map((n) => ({ value: String(n), label: `In class ${n} of 7` })),
  { value: "8", label: "Graduated" },
];

function RolesDialog({ person, onClose }: { person: PersonRow; onClose: () => void }) {
  const [picked, setPicked] = useState<Set<ExcoCode>>(() => new Set(person.excos));
  const [stage, setStage] = useState(String(person.fsStage));
  const [, start] = useTransition();
  const status = useStatus();
  const canRole = person.group === "member" && Boolean(person.unitId);
  const holdsRole = picked.size > 0 || person.roles.length > 0;

  function save() {
    const changes = canRole ? EXCOS.filter((e) => picked.has(e.code) !== person.excos.includes(e.code)) : [];
    const fsChanged = Number(stage) !== person.fsStage;
    onClose();
    if (!changes.length && !fsChanged) return;
    start(async () => {
      await status.run({ working: "Saving", done: `${person.name.split(/\s+/)[0]}'s details are saved` }, async () => {
        for (const e of changes) {
          const r = await setExcoAction({ personId: person.id, unitId: person.unitId!, role: e.code, on: picked.has(e.code) });
          if (!r.ok) return r;
        }
        if (fsChanged) {
          const r = await setFoundationAction({ personId: person.id, unitId: person.unitId, stage: Number(stage) });
          if (!r.ok) return r;
        }
        return { ok: true as const };
      });
    });
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[24rem] gap-6">
        <div className="space-y-1">
          <DialogTitle className="text-[1.1875rem]">{person.name}</DialogTitle>
          <DialogDescription className="text-[0.875rem] text-label-2">{person.unitName ?? "Not in a cell yet"}</DialogDescription>
        </div>
        <label className="grid gap-2">
          <span className="text-[0.8125rem] font-medium text-label-2">Foundation School</span>
          <SelectMenu label="Foundation School" value={stage} onChange={setStage} options={FS_OPTIONS} />
          {holdsRole && Number(stage) < 8 && (
            <span className="text-[0.75rem] text-destructive">Leadership roles normally need a Foundation School graduate.</span>
          )}
        </label>
        {canRole && (
          <div className="grid gap-1">
            <span className="text-[0.8125rem] font-medium text-label-2">Exco roles in {person.unitName}</span>
            {EXCOS.map((e) => (
              <label key={e.code} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl px-3 hover:bg-muted">
                <input
                  type="checkbox"
                  className="size-4 accent-[var(--primary)]"
                  checked={picked.has(e.code)}
                  onChange={(ev) => setPicked((s) => { const n = new Set(s); if (ev.target.checked) n.add(e.code); else n.delete(e.code); return n; })}
                />
                <span className="text-[0.9375rem]">{e.label}</span>
              </label>
            ))}
          </div>
        )}
        <PillButton className="w-full" onClick={save}>Save</PillButton>
      </DialogContent>
    </Dialog>
  );
}
