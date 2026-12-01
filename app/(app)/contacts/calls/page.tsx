import { cookies } from "next/headers";
import { CallerBar } from "@/components/caller/caller-bar";
import { CallerGateProvider } from "@/components/caller/caller-gate";
import { CallDeck, type DeckCard } from "@/components/calls/call-deck";
import { callerRoster } from "@/lib/callers";
import { getSession } from "@/lib/auth";
import { linkMinter } from "@/lib/link-mint";
import { linkSummaries } from "@/lib/link-activity";
import { loadAppData } from "@/lib/page-data";
import { dateOfDayIn } from "@/lib/data";
import { STATUS_LABEL } from "@/components/calls/labels";

export const metadata = { title: "Calls to make · Cell Ministry" };

const MAX_CARDS = 200;

// The day's calls as a deck: overdue follow-ups first, then people nobody has called yet.
export default async function CallsPage() {
  const store = await cookies();
  const session = await getSession();
  const callerName = store.get("caller_name")?.value ?? null;
  const callerSeniorId = store.get("caller_senior_id")?.value || null;
  const inviteTemplate = store.get("invite_template")?.value || undefined;
  const roster = await callerRoster();
  const { contacts, originOf, colorOf, seniorOf, plan } = await loadAppData();
  const mint = await linkMinter();
  const by = callerName ?? (session?.role === "caller" ? session.name : "Your leader");

  const mine = callerSeniorId ? contacts.filter((c) => seniorOf[c.groupId] === callerSeniorId) : contacts;
  // Lateness from real dates, so it holds whatever the campaign window says.
  const DAY = 86_400_000;
  // Whole calendar days between the follow-up date and today in Lagos.
  const today = Date.parse(new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" }));
  const lateBy = (c: (typeof contacts)[number]) =>
    c.followUpDay === null ? null : Math.round((today - Date.parse(dateOfDayIn(plan, c.followUpDay).toISOString().slice(0, 10))) / DAY);
  const due = mine
    .filter((c) => { const l = lateBy(c); return l !== null && l >= 0; })
    .sort((a, b) => (lateBy(b) ?? 0) - (lateBy(a) ?? 0));
  const fresh = mine.filter((c) => c.outcome === "not_contacted" && !due.includes(c));
  const queue = [...due, ...fresh].slice(0, MAX_CARDS);
  const links = await linkSummaries(queue.map((c) => c.id));

  const cards: DeckCard[] = queue.map((c) => {
    const late = due.includes(c) ? lateBy(c) : null;
    const reason =
      late === null ? "Not called yet" : late === 0 ? "Follow-up due today" : `Follow-up ${late} ${late === 1 ? "day" : "days"} late`;
    const origin = originOf[c.groupId];
    return {
      id: c.id,
      name: c.name,
      phone: c.phone,
      broughtBy: c.broughtBy,
      location: c.location,
      origin: origin ?? null,
      color: colorOf[c.groupId] ?? "var(--band)",
      reason,
      urgent: late !== null && late > 0,
      attempts: c.attempts,
      last: STATUS_LABEL[c.outcome],
      invite: links[c.id] ?? null,
      inviteLink: mint.invite(c, origin),
      handoffLink: mint.handoff(c, by, origin, c.outcome === "not_contacted" ? undefined : STATUS_LABEL[c.outcome]),
    };
  });

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <div className="space-y-1">
        <p className="text-[0.8125rem] text-label-2">{mint.eventName}</p>
        <h1 className="display text-[clamp(1.75rem,3.4vw,2.125rem)]">Calls to make</h1>
        <p className="text-[0.8125rem] text-label-2">
          {cards.length === 0
            ? "Nobody is waiting on a call."
            : `${due.length} follow-up${due.length === 1 ? "" : "s"} due, ${fresh.length} not called yet`}
        </p>
      </div>
      <CallerGateProvider callerName={callerName} roster={roster}>
        <CallerBar />
        <CallDeck cards={cards} eventName={mint.eventName} inviteTemplate={inviteTemplate} handedBy={by} />
      </CallerGateProvider>
    </div>
  );
}
