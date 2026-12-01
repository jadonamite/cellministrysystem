"use client";

import { useState } from "react";
import { useBrowserValue } from "@/lib/use-browser-value";
import { WhatsappIcon, PhoneSolidIcon } from "@/components/icons/brand";
import { GoldDot } from "@/components/site/front/GoldDot";
import { PillButton } from "@/components/ui/kit/PillButton";
import { useStatus } from "@/components/status/status-popup";
import { telLink, waLink } from "@/lib/contact-links";
import { cn } from "@/lib/utils";

type Props = { code: string; name: string; phone: string; by: string; broughtBy: string | null; cell: string | null; last: string | null; message: string };

const OUTCOMES = [
  { value: "answered", label: "Answered" },
  { value: "messaged", label: "Messaged on WhatsApp" },
  { value: "no_answer", label: "No answer" },
  { value: "busy", label: "Busy" },
  { value: "switched_off", label: "Switched off" },
  { value: "wrong_number", label: "Wrong number" },
] as const;
const ANSWERS = [
  { value: "coming", label: "Coming" },
  { value: "call_back_later", label: "Call back later" },
  { value: "not_coming", label: "Not coming" },
] as const;
const HELPER = "cm-helper-name";

export function HandoffView({ code, name, phone, by, broughtBy, cell, last, message }: Props) {
  const status = useStatus();
  const [outcome, setOutcome] = useState<string | null>(null);
  const [answer, setAnswer] = useState<string | null>(null);
  const [callBackAt, setCallBackAt] = useState("");
  const [note, setNote] = useState("");
  const saved = useBrowserValue(() => { try { return localStorage.getItem(HELPER) ?? ""; } catch { return ""; } }, "");
  const [typed, setHelper] = useState<string | null>(null);
  const helper = typed ?? saved;
  const [done, setDone] = useState(false);

  const reached = outcome === "answered" || outcome === "messaged";
  const ready = outcome && helper.trim().length >= 2 && (!reached || outcome === "messaged" || answer) && (answer !== "call_back_later" || callBackAt);

  async function save() {
    try { localStorage.setItem(HELPER, helper.trim()); } catch { /* private mode */ }
    const r = await status.run(
      { working: "Saving what happened", done: "Saved", line: () => `${by} can see it on ${name}'s card now.` },
      async () => {
        const res = await fetch(`/api/links/${code}`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "log", outcome, disposition: reached ? answer ?? undefined : undefined, callBackAt: callBackAt || undefined, note, helper }),
        });
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        return { ok: res.ok, error: d.error };
      },
    );
    if (r?.ok) setDone(true);
  }

  return (
    <>
      <div className="grid gap-2">
        <p className="text-[0.9375rem] text-label-2">{by} asked you to call</p>
        <h1 className="display text-[clamp(1.75rem,6vw,2.5rem)]">{name}</h1>
        <p className="text-[0.875rem] text-label-2">{[cell, broughtBy && `brought by ${broughtBy}`, last && `last time: ${last.toLowerCase()}`].filter(Boolean).join(" · ")}</p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <a href={telLink(phone)} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-4 text-[0.9375rem] font-medium text-primary-foreground">
          <PhoneSolidIcon className="size-4.5" /> Call
        </a>
        <a href={waLink(phone, message)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-border bg-card px-4 text-[0.9375rem] font-medium">
          <WhatsappIcon className="size-4.5 text-[#25D366]" /> WhatsApp
        </a>
      </div>

      {done ? (
        <p className="rounded-3xl bg-muted p-5 text-center text-[0.9375rem]">Thank you. {by} has it. You can close this page.</p>
      ) : (
        <div className="grid gap-5 rounded-3xl bg-card p-5">
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-[0.8125rem] font-semibold">What happened?</legend>
            <div className="flex flex-wrap gap-2">
              {OUTCOMES.map((o) => (
                <Chip key={o.value} on={outcome === o.value} onClick={() => { setOutcome(o.value); setAnswer(null); }}>{o.label}</Chip>
              ))}
            </div>
          </fieldset>

          {outcome === "answered" && (
            <fieldset className="grid gap-2">
              <legend className="mb-2 text-[0.8125rem] font-semibold">What did they say?</legend>
              <div className="flex flex-wrap gap-2">
                {ANSWERS.map((a) => (
                  <Chip key={a.value} on={answer === a.value} onClick={() => setAnswer(a.value)}>{a.label}</Chip>
                ))}
              </div>
              {answer === "call_back_later" && (
                <label className="mt-2 grid gap-1.5 text-[0.8125rem] text-label-2">
                  Call back on
                  <input type="date" value={callBackAt} onChange={(e) => setCallBackAt(e.target.value)} className="h-11 rounded-full border border-input bg-background px-4 text-foreground" />
                </label>
              )}
            </fieldset>
          )}

          <label className="grid gap-1.5 text-[0.8125rem] text-label-2">
            Anything {by} should know (optional)
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} className="rounded-2xl border border-input bg-background px-4 py-3 text-[0.9375rem] text-foreground" />
          </label>
          <label className="grid gap-1.5 text-[0.8125rem] text-label-2">
            Your name
            <input value={helper} onChange={(e) => setHelper(e.target.value)} maxLength={60} autoComplete="name" className="h-11 rounded-full border border-input bg-background px-4 text-[0.9375rem] text-foreground" />
          </label>

          <PillButton className="w-full" mark={<GoldDot />} disabled={!ready} onClick={save}>
            Save for {by}
          </PillButton>
        </div>
      )}
    </>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "min-h-11 rounded-full border px-4 text-[0.875rem] font-medium transition-colors",
        on ? "border-foreground bg-primary text-primary-foreground" : "border-input bg-background text-foreground hover:border-label-3",
      )}
    >
      {children}
    </button>
  );
}
