import { cookies } from "next/headers";
import { Icon } from "@/components/icons";
import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { fmtEventDay, pickEvent } from "@/lib/events";
import { loadEvents, activePlanWindow } from "@/lib/live-data";
import { loadAppData } from "@/lib/page-data";
import { setActiveEvent } from "./actions";
import { EventFormDialog } from "@/components/events/event-form-dialog";
import { cn } from "@/lib/utils";

export const metadata = { title: "Events · Outreach Call Center" };

const STATUS_BADGE: Record<string, "default" | "secondary" | "outline"> = {
  live: "default",
  upcoming: "secondary",
  ended: "outline",
};

export default async function EventsPage() {
  const store = await cookies();
  const events = await loadEvents();
  const activeId = pickEvent(events, store.get("active_event")?.value).id;
  const { contacts } = await loadAppData();
  const reached = contacts.filter((c) => c.contactedDay !== null).length;
  const plan = await activePlanWindow();
  const daysLeft = Math.max(plan.days - plan.todayIndex - 1, 0);
  const reachPct = plan.target ? Math.min(Math.round((reached / plan.target) * 100), 100) : 0;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title="Events"
        subtitle="Each event runs its own outreach campaign — the dashboard follows the active one"
      >
        <EventFormDialog mode="add" />
      </PageHeader>

      <section aria-label="Reach so far" className="card-soft bg-card rounded-3xl p-6 sm:p-6">
        <p className="text-label-2 text-[0.8125rem] font-medium">
          Event in {daysLeft} day{daysLeft === 1 ? "" : "s"}
        </p>
        <p className="mt-2 text-[2rem] leading-none font-bold tabular-nums">
          {reached.toLocaleString()}
          <span className="text-label-2 text-[0.9375rem] font-semibold"> / {plan.target.toLocaleString()}</span>
        </p>
        <div className="bg-muted mt-4 h-2 w-full overflow-hidden rounded-full">
          <div className="bg-gold h-full rounded-full" style={{ width: `${reachPct}%` }} />
        </div>
        <p className="text-label-2 mt-2 text-[0.8125rem]">{reachPct}% of the reach target</p>
      </section>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {events.map((e) => {
          const active = e.id === activeId;
          const isLive = e.status === "live";
          const campaignEnd = new Date(
            new Date(e.campaignStart).getTime() + e.campaignDays * 86_400_000
          );
          const pct = isLive ? Math.min(Math.round((reached / e.target) * 100), 100) : 0;
          return (
            <div
              key={e.id}
              className={cn(
                "card-soft bg-card rounded-3xl p-6 sm:p-6",
                active && "ring-primary ring-2"
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">{e.name}</h2>
                  <p className="text-muted-foreground mt-1 text-xs">
                    Campaign{" "}
                    {new Date(e.campaignStart).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      timeZone: "UTC",
                    })}{" "}
                    –{" "}
                    {campaignEnd.toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      timeZone: "UTC",
                    })}{" "}
                    · {Math.round(e.campaignDays / 7)} weeks
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className="rounded-full" variant={STATUS_BADGE[e.status]}>
                    {e.status}
                  </Badge>
                  {active && (
                    <Badge className="rounded-full" variant="outline">
                      active
                    </Badge>
                  )}
                  <EventFormDialog mode="edit" event={e} />
                </div>
              </div>

              <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                <div className="flex items-center gap-3">
                  <Icon name="events" className="text-muted-foreground size-4 shrink-0" />
                  <div>
                    <dt className="text-muted-foreground text-[10px] font-bold tracking-widest uppercase">
                      Event day
                    </dt>
                    <dd className="font-semibold">{fmtEventDay(e).split(" · ")[0]}</dd>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Icon name="clock" className="text-muted-foreground size-4 shrink-0" />
                  <div>
                    <dt className="text-muted-foreground text-[10px] font-bold tracking-widest uppercase">
                      Time
                    </dt>
                    <dd className="font-semibold">{fmtEventDay(e).split(" · ")[1]}</dd>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Icon name="target" className="text-muted-foreground size-4 shrink-0" />
                  <div>
                    <dt className="text-muted-foreground text-[10px] font-bold tracking-widest uppercase">
                      Reach target
                    </dt>
                    <dd className="font-semibold tabular-nums">
                      {e.target.toLocaleString()} people
                    </dd>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Icon name="user" className="text-muted-foreground size-4 shrink-0" />
                  <div>
                    <dt className="text-muted-foreground text-[10px] font-bold tracking-widest uppercase">
                      Admin
                    </dt>
                    <dd className="font-semibold">{e.admin}</dd>
                  </div>
                </div>
              </dl>

              {isLive && (
                <div className="mt-6">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-muted-foreground">
                      {reached.toLocaleString()} reached
                    </span>
                    <span className="text-primary tabular-nums">{pct}%</span>
                  </div>
                  <div className="bg-secondary mt-2 h-2 w-full overflow-hidden rounded-full">
                    <div
                      className="bg-primary h-full rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )}

              <form action={setActiveEvent} className="mt-6">
                <input type="hidden" name="id" value={e.id} />
                <button
                  type="submit"
                  disabled={active}
                  className={cn(
                    "w-full rounded-full py-3 text-xs font-bold transition-colors",
                    active
                      ? "bg-secondary text-muted-foreground"
                      : "bg-primary text-primary-foreground"
                  )}
                >
                  {active ? "Currently active" : "Open as dashboard"}
                </button>
              </form>
            </div>
          );
        })}
      </div>

      {events.length === 0 && (
        <p className="text-label-2 text-[0.875rem]">No events yet. Create one to start a campaign.</p>
      )}
    </div>
  );
}
