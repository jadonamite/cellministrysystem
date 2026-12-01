"use client";

import { useRef, useState, type PointerEvent } from "react";
import { Icon } from "@/components/icons";
import { GoldDot } from "@/components/site/front/GoldDot";
import { PillButton } from "@/components/ui/kit/PillButton";
import { LogCallDialog } from "@/components/contacts/log-call-dialog";
import { ShareLink } from "@/components/share/share-link";
import { useCallerGate } from "@/components/caller/caller-gate";
import type { LinkSummary } from "@/lib/link-activity";
import { cn } from "@/lib/utils";

export type DeckCard = {
  id: string;
  name: string;
  phone: string;
  broughtBy: string;
  location: string | null;
  origin: string | null;
  color: string;
  reason: string;
  urgent: boolean;
  attempts: number;
  last: string;
  invite: LinkSummary | null;
  inviteLink: string | null;
  handoffLink: string | null;
};

const SWIPE = 90;

// One person at a time. Tap the card to turn it over for their details. Call or message opens the
// call log; swipe right does the same. Skip (or swipe left) sends them to the back for later.
export function CallDeck({ cards, eventName, inviteTemplate, handedBy }: { cards: DeckCard[]; eventName: string; inviteTemplate?: string; handedBy: string }) {
  const { requireCaller } = useCallerGate();
  const [queue, setQueue] = useState(() => cards.map((c) => c.id));
  const [logged, setLogged] = useState<Set<string>>(() => new Set());
  const [flipped, setFlipped] = useState(false);
  const [leaving, setLeaving] = useState<"done" | "next" | null>(null);
  const [view, setView] = useState<"deck" | "list">("deck");
  const [logging, setLogging] = useState<DeckCard | null>(null);
  const [dx, setDx] = useState(0);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const byId = new Map(cards.map((c) => [c.id, c]));
  const deck = queue.filter((id) => !logged.has(id));
  const top = deck.length ? byId.get(deck[0]) : undefined;

  function open(card: DeckCard) {
    if (!requireCaller()) return;
    setLogging(card);
  }

  function animate(kind: "done" | "next", then: () => void) {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setLeaving(kind);
    setTimeout(() => {
      then();
      setLeaving(null);
      setFlipped(false);
      setDx(0);
    }, reduce ? 0 : 280);
  }

  function skip() {
    if (!top || leaving) return;
    animate("next", () => setQueue((q) => [...q.filter((id) => id !== top.id), top.id]));
  }

  function onLogged(id: string) {
    if (top?.id === id) animate("done", () => setLogged((s) => new Set(s).add(id)));
    else setLogged((s) => new Set(s).add(id));
  }

  const down = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest("button, a")) return;
    drag.current = { x: e.clientX, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const x = e.clientX - d.x;
    if (Math.abs(x) > 6) d.moved = true;
    setDx(x);
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (!d.moved) return void (setFlipped((f) => !f), setDx(0));
    if (dx > SWIPE && top) { setDx(0); open(top); }
    else if (dx < -SWIPE) skip();
    else setDx(0);
  };

  const doneCount = logged.size;
  const toggle = (
    <button type="button" onClick={() => setView(view === "deck" ? "list" : "deck")} className="mx-auto inline-flex min-h-11 items-center gap-2 px-4 text-[0.875rem] text-label-2 hover:text-foreground">
      <Icon name={view === "deck" ? "list" : "cards"} className="size-4" />
      {view === "deck" ? `See everyone as a list${doneCount ? `, ${doneCount} done` : ""}` : "Back to the cards"}
    </button>
  );

  const dialog = logging && (
    <LogCallDialog
      open
      onOpenChange={(o) => { if (!o) setLogging(null); }}
      contact={{ id: logging.id, name: logging.name, phone: logging.phone }}
      eventName={eventName}
      inviteTemplate={inviteTemplate}
      inviteLink={logging.inviteLink}
      onLogged={() => onLogged(logging.id)}
    />
  );

  if (cards.length === 0) {
    return (
      <div className="grid justify-items-center gap-2 rounded-3xl bg-card px-6 py-12 text-center">
        <p className="text-[1.1875rem] font-semibold">Nobody to call right now</p>
        <p className="max-w-[34ch] text-[0.875rem] text-label-2">New souls and follow-ups that come due show up here as cards.</p>
      </div>
    );
  }

  if (view === "list") {
    return (
      <div className="space-y-4">
        <p className="text-[0.8125rem] text-label-2" aria-live="polite">{doneCount} of {cards.length} done</p>
        <ul className="divide-y divide-border overflow-hidden rounded-3xl bg-card">
          {queue.map((id) => {
            const c = byId.get(id)!;
            const isDone = logged.has(id);
            return (
              <li key={id} className="flex items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className={cn("block truncate text-[0.9375rem] font-semibold", isDone && "text-label-3 line-through")}>{c.name}</span>
                  <span className={cn("block text-[0.75rem]", c.urgent ? "text-destructive" : "text-label-2")}>{isDone ? "Logged" : c.reason}</span>
                </span>
                {!isDone && (
                  <button type="button" onClick={() => open(c)} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 text-[0.8125rem] font-medium text-primary-foreground">
                    <Icon name="call" className="size-4" /> Call
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        <div className="flex justify-center">{toggle}</div>
        {dialog}
      </div>
    );
  }

  if (!top) {
    return (
      <div className="space-y-4">
        <div className="grid justify-items-center gap-2 rounded-3xl bg-card px-6 py-12 text-center">
          <p className="text-[1.1875rem] font-semibold">Every call is logged</p>
          <p className="text-[0.875rem] text-label-2">{doneCount} {doneCount === 1 ? "person" : "people"} done this round.</p>
        </div>
        <div className="flex justify-center">{toggle}</div>
      </div>
    );
  }

  const n = cards.findIndex((c) => c.id === top.id) + 1;
  return (
    <div className="space-y-5">
      <div className="deck-stack">
        {deck.slice(1, 3).reverse().map((id, i, arr) => (
          <div key={id} aria-hidden className="deck-card deck-under" style={{ ["--d" as string]: arr.length - i }} />
        ))}
        <div
          key={top.id}
          className={cn("deck-card deck-top", leaving && `is-${leaving}`, dx !== 0 && "is-dragging")}
          style={dx && !leaving ? { transform: `translateX(${dx}px) rotate(${dx / 18}deg)` } : undefined}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => { drag.current = null; setDx(0); }}
          tabIndex={0}
          onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); setFlipped((f) => !f); } }}
          role="group"
          aria-roledescription="call card"
          aria-label={`${n} of ${cards.length}: ${top.name}, ${top.reason}`}
        >
          <div className={cn("deck-flip", flipped && "is-flipped")}>
            <div className="deck-face deck-front" aria-hidden={flipped}>
              <div className="flex items-center justify-between text-[0.75rem] text-label-2">
                <span>{n} of {cards.length}</span>
                <span className={cn("rounded-full px-3 py-1 font-semibold", top.urgent ? "bg-destructive/12 text-destructive" : "bg-muted text-label-2")}>{top.reason}</span>
              </div>
              <div className="grid gap-3">
                <p className="display text-[clamp(1.75rem,6vw,2.5rem)] break-words">{top.name}</p>
                {top.origin && (
                  <span className="w-fit rounded-full px-3 py-1 text-[0.75rem] font-semibold" style={{ background: `color-mix(in srgb, ${top.color} 14%, transparent)`, color: top.color }}>
                    {top.origin}
                  </span>
                )}
                <p className="text-[0.875rem] text-label-2">
                  Brought by {top.broughtBy || "someone in the cell"}
                  {top.attempts > 0 && ` · ${top.attempts} ${top.attempts === 1 ? "try" : "tries"} so far`}
                </p>
                {top.invite && <InviteState s={top.invite} />}
              </div>
              <span className="text-center text-[0.75rem] text-label-3">Tap the card for their details</span>
            </div>
            <div className="deck-face deck-back" aria-hidden={!flipped}>
              <p className="text-[0.75rem] text-label-2">Details</p>
              <dl className="grid gap-3 text-[0.9375rem]">
                <Detail label="Phone"><span className="tabular-nums">{top.phone}</span></Detail>
                {top.location && <Detail label="Lives at">{top.location}</Detail>}
                <Detail label="Last time">{top.last}</Detail>
                <Detail label="Brought by">{top.broughtBy || "Not recorded"}</Detail>
              </dl>
              <span className="text-center text-[0.75rem] text-label-3">Tap to turn back</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-2">
        <PillButton className="w-full" mark={<GoldDot />} onClick={() => open(top)}>
          Call or message {top.name.split(/\s+/)[0]}
        </PillButton>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {deck.length > 1 && (
            <button type="button" onClick={skip} className="inline-flex min-h-11 items-center gap-2 px-4 text-[0.875rem] text-label-2 hover:text-foreground">
              Skip for now
            </button>
          )}
          {top.handoffLink && (
            <ShareLink
              path={top.handoffLink}
              title={`Please call ${top.name}`}
              text={`${handedBy} asked you to call ${top.name}. This link has their number and a short form to say how it went.`}
              label="Hand to a helper"
            />
          )}
        </div>
        <div className="flex justify-center">{toggle}</div>
      </div>
      {dialog}
    </div>
  );
}

function InviteState({ s }: { s: LinkSummary }) {
  const text = s.answer === "coming" ? "Said yes on their invite" : s.answer === "not_coming" ? "Said no on their invite" : "Opened their invite";
  return (
    <p className={cn("flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-[0.8125rem] font-medium", s.answer === "coming" ? "bg-gold/20" : "bg-muted")}>
      <Icon name={s.answer === "coming" ? "success" : "message"} className="size-4" /> {text}
    </p>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[0.75rem] text-label-2">{label}</dt>
      <dd className="m-0 font-medium">{children}</dd>
    </div>
  );
}
