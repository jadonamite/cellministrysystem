"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  ArrowUpRightIcon, BriefcaseIcon, CalendarCheckIcon, CaretDownIcon, CaretRightIcon, ChurchIcon,
  EnvelopeSimpleIcon, GraduationCapIcon, HandsPrayingIcon, NotePencilIcon, TrendUpIcon, UserPlusIcon,
} from "@phosphor-icons/react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { PillButton } from "@/components/ui/kit/PillButton";
import { SelectMenu } from "@/components/ui/kit/SelectMenu";
import { useStatus } from "@/components/status/status-popup";
import { fileReportAction } from "@/app/(app)/dashboard/actions";
import type { Attention, DashData, Detail, IconKey, Tile } from "@/lib/reports";
import type { Group } from "@/lib/people";
import { cn } from "@/lib/utils";
import { Count } from "@/components/motion/count";
import { ThemeToggle } from "@/components/theme-toggle";

const ICON: Record<IconKey, typeof ChurchIcon> = {
  UserPlus: UserPlusIcon, EnvelopeSimple: EnvelopeSimpleIcon, Briefcase: BriefcaseIcon, Church: ChurchIcon,
  HandsPraying: HandsPrayingIcon, CalendarCheck: CalendarCheckIcon, GraduationCap: GraduationCapIcon, TrendUp: TrendUpIcon,
};
const HERO: { key: Group; label: string; sub: string }[] = [
  { key: "member", label: "Members", sub: "verified members" },
  { key: "new_member", label: "New members", sub: "invited, and they came" },
  { key: "invitee", label: "Invitees", sub: "reached out to" },
];
const MEETINGS = [
  { value: "prayer", label: "Prayer and planning" },
  { value: "bible", label: "Bible study" },
  { value: "outreach", label: "Outreach" },
  { value: "fellowship", label: "Fellowship" },
];
const RANGES = [{ weeks: 13, label: "3 months" }, { weeks: 26, label: "6 months" }, { weeks: 52, label: "1 year" }];

type UnitOpt = { id: string; name: string; level: string; depth: number };

/**
 * The overview: one big number, one gauge, three tiles at a time. Everything else lives one tap away
 * in a pop-up: a tile's detail, the cells that need attention, the unit picker and the weekly report.
 */
export function OverviewView({ data, units, canPick, greeting }: { data: DashData; units: UnitOpt[]; canPick: boolean; greeting: string }) {
  const [hero, setHero] = useState<Group>("member");
  const [tab, setTab] = useState(data.tabs[1].key);
  const [open, setOpen] = useState<null | { kind: "tile"; tile: Tile } | { kind: "attention" } | { kind: "unit" } | { kind: "report" }>(null);
  const tiles = data.tabs.find((t) => t.key === tab)!.tiles;
  const h = data.hero[hero];
  const sub = HERO.find((x) => x.key === hero)!.sub;
  const close = (o: boolean) => !o && setOpen(null);
  const pendingReports = data.reportCells.filter((c) => !data.reportedThisWeek.includes(c.id)).length;

  return (
    <div className="ov">
      <div className="ov-light" aria-hidden />
      <section className="ov-top">
        <div data-rise>
          <p className="ov-greet">{greeting}</p>
          <div className="ov-name">
            <span className="ov-level">{data.unit.level}</span>
            {canPick ? (
              <button type="button" className="ov-title" onClick={() => setOpen({ kind: "unit" })} aria-label={`${data.unit.level} ${data.unit.name}. Show another unit`}>
                {data.unit.name} <CaretDownIcon weight="bold" size={24} />
              </button>
            ) : (
              <h1 className="ov-title" style={{ cursor: "default" }}>{data.unit.name}</h1>
            )}
          </div>
          <div className="ov-pills" role="tablist" aria-label="Who to count">
            {HERO.map((x) => (
              <button key={x.key} type="button" role="tab" aria-selected={hero === x.key} className="ov-pill" onClick={() => setHero(x.key)}>
                {x.label}
              </button>
            ))}
          </div>
          <div className="ov-hero">
            <div>
              <div className="ov-delta">{h.delta}</div>
              <div className="ov-score" aria-label={`${h.n} ${sub}`}><Count value={h.n} /></div>
            </div>
            <Gauge pct={data.gauge.pct} label={data.gauge.label} />
          </div>
        </div>

        <div data-rise>
          <div className="ov-tabrow">
            <div className="ov-tabs" role="tablist" aria-label="Figures">
              {data.tabs.map((t) => (
                <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} className="ov-pill" onClick={() => setTab(t.key)}>
                  {t.label}
                </button>
              ))}
            </div>
            <ThemeToggle />
          </div>
          <div className="ov-grid" key={tab}>
            {tiles.map((t, i) => {
              const Ic = ICON[t.icon];
              return (
                <article key={t.key} className={cn("ov-tile", t.glass && "is-glass")} style={{ ["--i" as string]: i }}>
                  <div className="ov-head">
                    <span className="ov-ic" aria-hidden>
                      <Ic weight="fill" size={18} />
                      {t.alert && <span className="ov-dot" />}
                    </span>
                    <button type="button" className="ov-go" aria-label={`Open ${t.label}`} onClick={() => setOpen({ kind: "tile", tile: t })}>
                      <ArrowUpRightIcon weight="bold" size={16} />
                    </button>
                  </div>
                  <div>
                    <div className="ov-lab">{t.label}</div>
                    <div className="ov-val"><Count className="n" value={t.value} /><small>{t.unit}</small></div>
                  </div>
                </article>
              );
            })}
          </div>
          <button type="button" className={cn("ov-attn", data.attention.length === 0 && "is-calm")} onClick={() => setOpen({ kind: "attention" })}>
            <span><i aria-hidden />{data.attention.length ? `${data.attention.length} ${data.attention.length === 1 ? "cell needs" : "cells need"} attention` : "Every cell is on track"}</span>
            <span className="ov-go" aria-hidden><ArrowUpRightIcon weight="bold" size={16} /></span>
          </button>
          {data.reportCells.length > 0 && data.reportCells.length <= 12 && (
            <div className="ov-actions">
              <PillButton onClick={() => setOpen({ kind: "report" })} mark={<NotePencilIcon weight="fill" size={15} />}>
                {pendingReports ? "File this week's report" : "Update this week's report"}
              </PillButton>
            </div>
          )}
        </div>
      </section>

      <History history={data.history} />

      <Dialog open={open?.kind === "tile"} onOpenChange={close}>
        {open?.kind === "tile" && <DetailSheet detail={open.tile.detail} />}
      </Dialog>
      <Dialog open={open?.kind === "attention"} onOpenChange={close}>
        {open?.kind === "attention" && <AttentionSheet items={data.attention} />}
      </Dialog>
      <Dialog open={open?.kind === "unit"} onOpenChange={close}>
        {open?.kind === "unit" && <UnitSheet units={units} current={data.unit.id} onPicked={() => setOpen(null)} />}
      </Dialog>
      <Dialog open={open?.kind === "report"} onOpenChange={close}>
        {open?.kind === "report" && <ReportSheet cells={data.reportCells} reported={data.reportedThisWeek} week={data.week} onDone={() => setOpen(null)} onRetry={() => setOpen({ kind: "report" })} />}
      </Dialog>
    </div>
  );
}

function Gauge({ pct, label }: { pct: number; label: string }) {
  // Semicircle from left to right; the dark arc covers pct of it.
  const p = Math.min(Math.max(pct, 0), 100);
  return (
    <div className="ov-gauge" role="img" aria-label={`${pct}% ${label}`}>
      <svg viewBox="0 0 210 130" aria-hidden>
        <path d="M15 120 A90 90 0 0 1 195 120" fill="none" stroke="var(--ov-line)" strokeWidth="10" />
        <path className="ov-arc" d="M15 120 A90 90 0 0 1 195 120" pathLength={100} fill="none" stroke="var(--ov-ink)" strokeWidth="10" style={{ strokeDashoffset: 100 - p }} />
      </svg>
      <div className="v"><b><Count value={`${pct}%`} /></b>{label}</div>
    </div>
  );
}

function History({ history }: { history: { date: string; n: number }[] }) {
  const [weeks, setWeeks] = useState(13);
  const shown = history.slice(-weeks);
  const [pick, setPick] = useState<number | null>(null);
  const max = Math.max(10, ...shown.map((p) => p.n));
  const top = Math.ceil(max / 10) * 10;
  const at = pick ?? shown.reduce((best, p, i) => (p.n >= shown[best].n ? i : best), 0);
  const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
  const any = shown.some((p) => p.n > 0);
  return (
    <section className="ov-band" aria-labelledby="ov-hist" data-rise>
      <span className="ov-notch" aria-hidden />
      <div className="ov-bhead">
        <h2 id="ov-hist">Sunday history</h2>
        <div className="ov-seg">
          {RANGES.map((r) => (
            <button key={r.weeks} type="button" aria-pressed={weeks === r.weeks} onClick={() => { setWeeks(r.weeks); setPick(null); }}>{r.label}</button>
          ))}
        </div>
      </div>
      {any ? (
        <div className="ov-chart">
          <span className="ov-yl" style={{ top: 0 }}>{top}</span>
          <span className="ov-yl" style={{ top: "50%" }}>{top / 2}</span>
          {shown.map((p, i) => (
            <button
              key={p.date}
              type="button"
              className={cn(i === at && "is-on")}
              style={{ ["--h" as string]: `${(p.n / top) * 100}%`, ["--i" as string]: i }}
              aria-label={`Sunday ${fmt(p.date)}: ${p.n}`}
              onMouseEnter={() => setPick(i)}
              onFocus={() => setPick(i)}
              onClick={() => setPick(i)}
            />
          ))}
          <div
            className="ov-tip"
            style={{
              left: `calc(40px + (100% - 40px) * ${(at + 0.5) / shown.length})`,
              // Keep the label inside the band at either end.
              transform: `translateX(${(at + 0.5) / shown.length > 0.7 ? "-100%" : (at + 0.5) / shown.length < 0.3 ? "0" : "-50%"})`,
            }}
            aria-live="polite"
          >
            <b>{shown[at].n}</b>Sunday {fmt(shown[at].date)}
          </div>
        </div>
      ) : (
        <p className="ov-empty">No Sunday attendance recorded for these weeks yet.</p>
      )}
    </section>
  );
}

const sheet = "ov-sheet max-w-[34rem] gap-6 rounded-[32px] p-6";

function DetailSheet({ detail }: { detail: Detail }) {
  const [list, setList] = useState(0);
  const current = detail.lists[list];
  const max = Math.max(1, ...detail.breakdown.map((b) => b.of ?? b.value));

  function csv() {
    const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
    const lines = [["Name", "Cell", "Phone", "Note"].join(","), ...current.people.map((p) => [p.name, p.cell ?? "", p.phone, p.meta].map(esc).join(","))];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    a.download = `${detail.title} - ${current.label}.csv`.replace(/[^\w ,.-]/g, "");
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <DialogContent className={sheet} data-print>
      <div className="space-y-2">
        <DialogTitle className="text-[1.375rem] font-medium">{detail.title}</DialogTitle>
        <div className="ov-big"><b>{detail.big}</b></div>
        <DialogDescription className="text-[0.875rem] text-label-2">{detail.note}</DialogDescription>
      </div>
      {detail.breakdown.length > 0 && (
        <div>
          <p className="text-[0.8125rem] text-label-2">{detail.breakdownLabel}</p>
          <ul className="ov-rows">
            {detail.breakdown.map((b) => (
              <li key={b.id}>
                <Link href={`/dashboard?unit=${b.id}`} className="ov-row">
                  <span>
                    {b.name}
                    <span className="ov-meter" aria-hidden><i style={{ width: `${(b.value / max) * 100}%` }} /></span>
                  </span>
                  <span className="flex items-center gap-2 tabular-nums"><b className="font-medium">{b.value}</b>{b.of !== undefined && <span className="text-label-2">/ {b.of}</span>}<CaretRightIcon weight="bold" size={14} /></span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      {detail.lists.length > 0 && (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="List" data-noprint>
            {detail.lists.map((l, i) => (
              <button key={l.label} type="button" role="tab" aria-selected={i === list} onClick={() => setList(i)}
                className={cn("min-h-11 rounded-full border px-4 text-[0.8125rem]", i === list ? "border-foreground bg-foreground text-background" : "border-border")}>
                {l.label} · {l.total}
              </button>
            ))}
          </div>
          {current.people.length ? (
            <ul className="ov-rows max-h-[16rem] overflow-y-auto print:max-h-none">
              {current.people.map((p, i) => (
                <li key={`${p.phone}-${i}`} className="ov-row">
                  <span className="truncate">{p.name}{p.cell && <span className="text-label-2"> · {p.cell}</span>}</span>
                  <span className="text-[0.8125rem] text-label-2">{p.meta}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[0.875rem] text-label-2">Nobody here.</p>
          )}
          {current.total > current.people.length && <p className="text-[0.75rem] text-label-2">Showing {current.people.length} of {current.total}. The CSV has them all from People.</p>}
        </div>
      )}
      <div className="flex flex-wrap gap-2" data-noprint>
        {detail.peopleHref && <PillButton onClick={() => (window.location.href = detail.peopleHref!)}>Open in People</PillButton>}
        {current && current.people.length > 0 && (
          <>
            <button type="button" onClick={csv} className="inline-flex min-h-11 items-center rounded-full border border-border px-6 text-[0.875rem] hover:border-label-3">CSV</button>
            <button type="button" onClick={() => window.print()} className="inline-flex min-h-11 items-center rounded-full border border-border px-6 text-[0.875rem] hover:border-label-3">PDF</button>
          </>
        )}
      </div>
    </DialogContent>
  );
}

const TINTS = ["from-[#6F8494] to-[#3A4550]", "from-[#7E8F2A] to-[#3F4A12]", "from-[#A68B97] to-[#5E4752]"];

function AttentionSheet({ items }: { items: Attention[] }) {
  return (
    <DialogContent className={sheet}>
      <div className="space-y-1">
        <DialogTitle className="text-[1.375rem] font-medium">{items.length ? `${items.length} ${items.length === 1 ? "cell needs" : "cells need"} attention` : "Every cell is on track"}</DialogTitle>
        <DialogDescription className="text-[0.875rem] text-label-2">
          {items.length ? "Cells without a leader, without a meeting reported in two weeks, or close to dividing." : "Every cell has a leader and reported a meeting in the last two weeks."}
        </DialogDescription>
      </div>
      {items.length > 0 && (
        <ul className="grid max-h-[60vh] gap-3 overflow-y-auto">
          {items.map((a, i) => (
            <li key={`${a.unitId}-${a.fix}`} className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-3xl bg-gradient-to-br px-6 py-4 text-white", TINTS[i % 3])}>
              <span className="min-w-0">
                <span className="block truncate text-[1.0625rem] font-medium">{a.name}</span>
                <span className="block text-[0.8125rem] text-white/75">{a.why}</span>
              </span>
              {a.fix === "remind" && a.leaderPhone ? (
                <a
                  className="inline-flex min-h-11 items-center rounded-full bg-white px-4 text-[0.8125rem] font-medium text-[#111]"
                  href={`https://wa.me/${a.leaderPhone.replace(/^0/, "234").replace(/\D/g, "")}?text=${encodeURIComponent(`Hello ${a.leaderName?.split(/\s+/)[0] ?? ""}, please file ${a.name}'s cell report for this week on Cell Ministry.`)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Remind leader
                </a>
              ) : (
                <Link className="inline-flex min-h-11 items-center rounded-full bg-white px-4 text-[0.8125rem] font-medium text-[#111]" href={`/teams/${a.unitId}`}>
                  {a.fix === "leader" ? "Set leader" : "Plan division"}
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </DialogContent>
  );
}

function UnitSheet({ units, current, onPicked }: { units: UnitOpt[]; current: string | null; onPicked: () => void }) {
  const router = useRouter();
  return (
    <DialogContent className={sheet}>
      <div className="space-y-1">
        <DialogTitle className="text-[1.375rem] font-medium">Show the dashboard for</DialogTitle>
        <DialogDescription className="sr-only">Pick a unit</DialogDescription>
      </div>
      <ul className="ov-rows max-h-[60vh] overflow-y-auto">
        {units.map((u) => (
          <li key={u.id}>
            <button type="button" className="ov-row" onClick={() => { onPicked(); router.push(`/dashboard?unit=${u.id}`); }} aria-current={u.id === current ? "true" : undefined}>
              <span className={cn("truncate", u.id === current && "font-semibold")} style={{ paddingLeft: `${Math.min(u.depth, 6) * 16}px` }}>{u.name}</span>
              <span className="text-[0.75rem] text-label-2">{u.level}</span>
            </button>
          </li>
        ))}
      </ul>
    </DialogContent>
  );
}

function ReportSheet({ cells, reported, week, onDone, onRetry }: { cells: { id: string; name: string }[]; reported: string[]; week: string; onDone: () => void; onRetry: () => void }) {
  const [cell, setCell] = useState(cells.find((c) => !reported.includes(c.id))?.id ?? cells[0].id);
  const [held, setHeld] = useState<boolean | null>(null);
  const [meeting, setMeeting] = useState("");
  const [attended, setAttended] = useState("");
  const [tuesday, setTuesday] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();
  const status = useStatus();
  const name = cells.find((c) => c.id === cell)?.name ?? "the cell";
  const weekLabel = new Date(`${week}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
  const field = "h-12 w-full rounded-full border border-input bg-card px-4 text-[0.9375rem] tabular-nums outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30";

  function save() {
    setError(null);
    if (held === null) return setError("Say whether the cell meeting held.");
    if (held && !meeting) return setError("Pick which meeting it was.");
    if (held && !/^\d+$/.test(attended)) return setError("Enter how many came to the meeting.");
    if (tuesday && !/^\d+$/.test(tuesday)) return setError("Tuesday prayer is a number.");
    onDone();
    start(async () => {
      await status.run(
        { working: `Filing ${name}'s report`, done: `${name}'s report is in`, line: () => "It shows on the dashboard for every leader above you." },
        () => fileReportAction({ unitId: cell, held, meeting: held ? (meeting as "prayer") : null, attended: held ? Number(attended) : 0, tuesday: tuesday === "" ? null : Number(tuesday) }),
        { label: "Back to the report", onClick: onRetry }
      );
    });
  }

  return (
    <DialogContent className={sheet}>
      <div className="space-y-1">
        <DialogTitle className="text-[1.375rem] font-medium">This week&apos;s report</DialogTitle>
        <DialogDescription className="text-[0.875rem] text-label-2">Week of {weekLabel}. Filing again replaces it.</DialogDescription>
      </div>
      {cells.length > 1 && (
        <label className="grid gap-2">
          <span className="text-[0.8125rem] text-label-2">Cell</span>
          <SelectMenu label="Cell" value={cell} onChange={setCell} options={cells.map((c) => ({ value: c.id, label: c.name, hint: reported.includes(c.id) ? "Filed" : undefined }))} />
        </label>
      )}
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-[0.8125rem] text-label-2">Did the cell meeting hold?</legend>
        <div className="grid grid-cols-2 gap-2" role="radiogroup">
          {[true, false].map((v) => (
            <button key={String(v)} type="button" role="radio" aria-checked={held === v} onClick={() => setHeld(v)}
              className={cn("min-h-12 rounded-full border text-[0.9375rem]", held === v ? "border-foreground bg-foreground text-background" : "border-border")}>
              {v ? "Yes, it held" : "No"}
            </button>
          ))}
        </div>
      </fieldset>
      {held && (
        <>
          <label className="grid gap-2">
            <span className="text-[0.8125rem] text-label-2">Which meeting</span>
            <SelectMenu label="Which meeting" value={meeting} onChange={setMeeting} placeholder="Choose" options={MEETINGS} />
          </label>
          <label className="grid gap-2">
            <span className="text-[0.8125rem] text-label-2">How many came</span>
            <input className={field} inputMode="numeric" value={attended} onChange={(e) => setAttended(e.target.value.replace(/\D/g, "").slice(0, 3))} />
          </label>
        </>
      )}
      <label className="grid gap-2">
        <span className="text-[0.8125rem] text-label-2">Tuesday prayer meeting: how many came</span>
        <input className={field} inputMode="numeric" value={tuesday} onChange={(e) => setTuesday(e.target.value.replace(/\D/g, "").slice(0, 3))} placeholder="Leave empty if you don't know" />
      </label>
      {error && <p role="alert" className="text-[0.8125rem] text-destructive">{error}</p>}
      <PillButton className="w-full" onClick={save}>File the report</PillButton>
    </DialogContent>
  );
}
