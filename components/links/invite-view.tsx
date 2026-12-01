"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";
import { GoldDot } from "@/components/site/front/GoldDot";
import { PillButton } from "@/components/ui/kit/PillButton";
import { useStatus } from "@/components/status/status-popup";

type Props = {
  code: string;
  firstName: string;
  eventName: string;
  when: string | null;
  venue: { name: string; address: string; mapsUrl: string };
  broughtBy: string | null;
  cell: string | null;
  hasCalendar: boolean;
};

export function InviteView({ code, firstName, eventName, when, venue, broughtBy, cell, hasCalendar }: Props) {
  const status = useStatus();
  const [answer, setAnswer] = useState<"coming" | "not_coming" | null>(null);

  async function reply(action: "coming" | "not_coming") {
    const r = await status.run(
      {
        working: "Sending your answer",
        done: action === "coming" ? `See you there, ${firstName}` : "Thanks for letting us know",
        line: () => (action === "coming" ? "We've let your cell know you're coming." : "You're welcome any Sunday you can make it."),
      },
      async () => {
        const res = await fetch(`/api/links/${code}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action }) });
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        return { ok: res.ok, error: d.error };
      },
    );
    if (r?.ok) setAnswer(action);
  }

  return (
    <>
      <div className="grid gap-2">
        <p className="text-[0.9375rem] text-label-2">{firstName}, you&apos;re invited to</p>
        <h1 className="display text-[clamp(1.75rem,6vw,2.5rem)]">{eventName}</h1>
      </div>

      <dl className="grid gap-4 rounded-3xl bg-card p-5 text-[0.9375rem] dark:bg-card">
        {when && (
          <Row icon="calendar" label="When">
            {when}
          </Row>
        )}
        <Row icon="pin" label="Where">
          {venue.name}
          <span className="block text-[0.8125rem] text-label-2">{venue.address}</span>
          <a href={venue.mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-11 items-center text-[0.875rem] font-medium text-band underline-offset-4 hover:underline">
            Open in Maps
          </a>
        </Row>
        {(broughtBy || cell) && (
          <Row icon="teams" label="Expecting you">
            {[broughtBy, cell].filter(Boolean).join(" and ")}
          </Row>
        )}
      </dl>

      {answer === null ? (
        <div className="grid gap-2">
          <PillButton className="w-full" mark={<GoldDot />} onClick={() => reply("coming")}>
            I&apos;ll be there
          </PillButton>
          <button type="button" onClick={() => reply("not_coming")} className="mx-auto min-h-11 px-4 text-[0.875rem] text-label-2 underline-offset-4 hover:text-foreground hover:underline">
            I can&apos;t make it this time
          </button>
        </div>
      ) : (
        <p className="flex items-center justify-center gap-2 rounded-full bg-muted px-4 py-3 text-[0.9375rem]">
          <Icon name="success" className="size-5 text-[var(--team-2)]" />
          {answer === "coming" ? "You said you're coming." : "You said you can't make it."}
          <button type="button" onClick={() => setAnswer(null)} className="min-h-11 px-2 text-[0.8125rem] text-label-2 underline underline-offset-4">
            Change
          </button>
        </p>
      )}

      {hasCalendar && (
        <a href={`/api/links/${code}/ics`} className="mx-auto inline-flex min-h-11 items-center gap-2 px-4 text-[0.875rem] font-medium">
          <Icon name="calendar-add" className="size-5" /> Add to my calendar
        </a>
      )}
    </>
  );
}

function Row({ icon, label, children }: { icon: "calendar" | "pin" | "teams"; label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[1.5rem_1fr] gap-3">
      <Icon name={icon} className="mt-0.5 size-5 text-band" />
      <div>
        <dt className="text-[0.75rem] text-label-2">{label}</dt>
        <dd className="m-0 font-medium">{children}</dd>
      </div>
    </div>
  );
}
