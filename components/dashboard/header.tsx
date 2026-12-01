import { PillLink } from "@/components/ui/kit/PillButton";
import { GoldDot } from "@/components/site/front/GoldDot";
import { ThemeToggle } from "@/components/theme-toggle";

interface Props {
  adminName: string;
  eventName: string;
  week: number;
  totalWeeks: number;
  contacts: number;
  teams: number;
  target: number;
}

// The overview's one focal line: the event, with the week and the main action beside it.
export function DashboardHeader({ adminName, eventName, week, totalWeeks, contacts, teams, target }: Props) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="grid min-w-0 gap-2">
        <p className="text-[0.8125rem] text-label-2">Good day, {adminName}</p>
        <h1 className="display truncate text-[clamp(1.75rem,3.4vw,2.125rem)]">{eventName}</h1>
        <p className="text-[0.8125rem] text-label-2">
          {contacts.toLocaleString()} souls across {teams} ministry teams · target {target.toLocaleString()}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <span className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-4 text-[0.8125rem] font-medium text-label-2">
          Week {week} of {totalWeeks}
        </span>
        <PillLink href="/contacts/new" mark={<GoldDot />}>Add soul</PillLink>
        <ThemeToggle />
      </div>
    </header>
  );
}
