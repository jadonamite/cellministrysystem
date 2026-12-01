import { buildTree, getGroups } from "@/lib/groups";
import { loadContacts, activePlanWindow } from "@/lib/live-data";

/**
 * The sidebar's "reach so far" card. Isolated into its own async component so
 * the heavy all-contacts load it needs streams in via <Suspense> instead of
 * blocking the whole app shell (and every navigation) behind it.
 */
export async function SidebarProgress() {
  const plan = await activePlanWindow();
  const groups = await getGroups();
  const contacts = await loadContacts();
  const reached = contacts.filter((c) => c.contactedDay !== null).length;
  const target = plan.target;
  const daysLeft = Math.max(plan.days - plan.todayIndex - 1, 0);
  const pct = target ? Math.min(Math.round((reached / target) * 100), 100) : 0;

  return (
    <div className="rounded-2xl bg-sidebar-accent p-4">
      <p className="text-[0.75rem] font-semibold text-sidebar-foreground/70">
        Event in {daysLeft} day{daysLeft === 1 ? "" : "s"}
      </p>
      <p className="mt-2 text-lg leading-none font-bold tabular-nums">
        {reached.toLocaleString()}
        <span className="text-[0.75rem] font-semibold text-sidebar-foreground/60">
          {" "}/ {target.toLocaleString()}
        </span>
      </p>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-sidebar-foreground/12">
        <div className="h-full rounded-full bg-gold" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-[0.75rem] text-sidebar-foreground/70">{pct}% of reach target</p>
    </div>
  );
}

/** Matching placeholder shown while the card streams. */
export function SidebarProgressSkeleton() {
  return (
    <div className="rounded-2xl bg-sidebar-accent p-4">
      <div className="bg-sidebar-foreground/12 h-2.5 w-24 animate-pulse rounded" />
      <div className="bg-sidebar-foreground/12 mt-3 h-5 w-20 animate-pulse rounded" />
      <div className="bg-sidebar-foreground/12 mt-3 h-2 w-full animate-pulse rounded-full" />
      <div className="bg-sidebar-foreground/12 mt-2 h-3 w-28 animate-pulse rounded" />
    </div>
  );
}
