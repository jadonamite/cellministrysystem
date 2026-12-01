export type EventStatus = "live" | "upcoming" | "ended";

export interface OutreachEvent {
  id: string;
  name: string;
  /** call center admin responsible for this event */
  admin: string;
  /** people to reach before event day */
  target: number;
  /** event-day start/stop */
  eventStart: string; // ISO
  eventEnd: string;
  /** outreach campaign window feeding the event */
  campaignStart: string; // ISO date
  campaignDays: number;
  status: EventStatus;
}

/**
 * Stand-in for "no event", so the plan-window maths and the shell keep rendering when there are no
 * events. Its window is a single zero-target day, which reads as a blank dashboard.
 */
export const NO_EVENT: OutreachEvent = {
  id: "none",
  name: "No active event",
  admin: "—",
  target: 0,
  eventStart: "1970-01-01T00:00:00Z",
  eventEnd: "1970-01-01T00:00:00Z",
  campaignStart: "1970-01-01",
  campaignDays: 1,
  status: "upcoming",
};

/** The live event, else the next upcoming one, else the most recent. */
export function defaultEvent(events: OutreachEvent[]): OutreachEvent {
  return (
    events.find((e) => e.status === "live") ??
    events.find((e) => e.status === "upcoming") ??
    events.at(-1) ??
    NO_EVENT
  );
}

/** The event the admin picked (cookie id), falling back to the default. */
export function pickEvent(events: OutreachEvent[], id: string | undefined): OutreachEvent {
  return events.find((e) => e.id === id) ?? defaultEvent(events);
}

export function fmtEventDay(e: OutreachEvent): string {
  const start = new Date(e.eventStart);
  const end = new Date(e.eventEnd);
  const day = start.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Africa/Lagos",
  });
  const t = (d: Date) =>
    d.toLocaleTimeString("en-GB", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "Africa/Lagos",
    });
  return `${day} · ${t(start)} – ${t(end)}`;
}
