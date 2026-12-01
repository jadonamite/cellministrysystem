import type { Metadata } from "next";
import photo from "@/public/images/zoneg/live/worship-hands.jpg";
import { LinkGone, LinkShell } from "@/components/links/link-shell";
import { HandoffView } from "@/components/links/handoff-view";
import { openLink } from "@/lib/links";
import { recordLinkEvent } from "@/lib/link-activity";
import { DEFAULT_INVITE, fillInvite } from "@/lib/contact-links";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "A call to make · Cell Ministry", robots: { index: false, follow: false } };

// One follow-up a leader handed to a helper: who to call, how, and a short form to say what happened.
export default async function HandoffPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const p = openLink(code, "f");
  if (p) await recordLinkEvent(p.t, p.c, "handoff_opened");
  return (
    <LinkShell photo={photo}>
      {p ? (
        <HandoffView
          code={code}
          name={p.n}
          phone={p.p}
          by={p.by}
          broughtBy={p.b ?? null}
          cell={p.o ?? null}
          last={p.l ?? null}
          message={fillInvite(DEFAULT_INVITE, p.n, p.e)}
        />
      ) : (
        <LinkGone title="This link has ended" line="Hand-over links last three days. Ask the leader who sent it for a new one." />
      )}
    </LinkShell>
  );
}
