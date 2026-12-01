import { openLink } from "@/lib/links";
import { VENUE } from "@/lib/site-content";

export const runtime = "nodejs";

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s: string) => s.replace(/[\;,]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");

// The invited event as a calendar file, so it lands in the phone's calendar with a reminder.
export async function GET(_request: Request, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params;
  const p = openLink(code, "i");
  if (!p?.s) return new Response("This invite has expired.", { status: 410 });
  const start = new Date(p.s);
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//BLWZONEG//Cell Ministry//EN", "BEGIN:VEVENT",
    `UID:${p.c}-${stamp(start)}@blwzoneg`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(p.e)}`, `LOCATION:${esc(`${VENUE.name}, ${VENUE.address}`)}`,
    "BEGIN:VALARM", "TRIGGER:-PT2H", "ACTION:DISPLAY", `DESCRIPTION:${esc(p.e)}`, "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  return new Response(ics, {
    headers: { "content-type": "text/calendar; charset=utf-8", "content-disposition": 'attachment; filename="invite.ics"', "cache-control": "no-store" },
  });
}
