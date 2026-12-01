import type { Metadata } from "next";
import photo from "@/public/images/zoneg/live/raised-hands.jpg";
import { LinkGone, LinkShell } from "@/components/links/link-shell";
import { InviteView } from "@/components/links/invite-view";
import { openLink } from "@/lib/links";
import { recordLinkEvent } from "@/lib/link-activity";
import { VENUE } from "@/lib/site-content";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "You're invited · BLWZONEG", robots: { index: false, follow: false } };

const when = (iso: string) => {
  const d = new Date(iso);
  const day = d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Lagos" });
  const time = d.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Africa/Lagos" });
  return `${day}, ${time}`;
};

// A soul's own invite: the event, where and when, who is expecting them, and a one-tap answer.
export default async function InvitePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const p = openLink(code, "i");
  if (p) await recordLinkEvent(p.t, p.c, "invite_opened");
  return (
    <LinkShell photo={photo}>
      {p ? (
        <InviteView
          code={code}
          firstName={p.n}
          eventName={p.e}
          when={p.s ? when(p.s) : null}
          venue={VENUE}
          broughtBy={p.b ?? null}
          cell={p.o ?? null}
          hasCalendar={Boolean(p.s)}
        />
      ) : (
        <LinkGone title="This invite has ended" line="The event it was for has passed, or the link was cut short when it was copied." />
      )}
    </LinkShell>
  );
}
