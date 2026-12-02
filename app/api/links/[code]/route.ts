import { revalidatePath, revalidateTag } from "next/cache";
import { openLink } from "@/lib/links";
import { recordLinkEvent } from "@/lib/link-activity";
import { CALL_OUTCOMES, DISPOSITIONS, type CallOutcome, type Disposition } from "@/lib/outreach";
import { isObjectId, outreachFetch, outreachWired } from "@/lib/outreach-api";

export const runtime = "nodejs";

type Body = { action?: string; outcome?: string; disposition?: string; note?: string; helper?: string; callBackAt?: string };

// Answers from link pages: a soul's reply to their invite, or a helper logging a handed-over call.
export async function POST(request: Request, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params;
  const body = (await request.json().catch(() => ({}))) as Body;

  if (body.action === "coming" || body.action === "not_coming") {
    const p = openLink(code, "i");
    if (!p) return Response.json({ error: "This invite has expired." }, { status: 410 });
    const coming = body.action === "coming";
    try {
      await writeLog({ contactId: p.c, outcome: "answered", disposition: coming ? "coming" : "not_coming", channel: "message", callerId: "invite-link", note: coming ? "Said yes on their invite page." : "Said no on their invite page." });
    } catch (e) {
      return Response.json({ error: (e as Error).message }, { status: 502 });
    }
    await recordLinkEvent(p.t, p.c, coming ? "invite_coming" : "invite_not_coming");
    refresh();
    return Response.json({ ok: true });
  }

  if (body.action === "log") {
    const p = openLink(code, "f");
    if (!p) return Response.json({ error: "This link has expired. Ask for a new one." }, { status: 410 });
    const outcome = body.outcome as CallOutcome;
    const meta = CALL_OUTCOMES[outcome];
    if (!meta) return Response.json({ error: "Pick what happened." }, { status: 400 });
    const disposition = body.disposition && body.disposition in DISPOSITIONS ? (body.disposition as Disposition) : undefined;
    if (disposition && !meta.reached) return Response.json({ error: "Only pick an answer if you spoke to them." }, { status: 400 });
    if (disposition === "call_back_later" && !body.callBackAt) return Response.json({ error: "Pick the day to call back." }, { status: 400 });
    const helper = (body.helper ?? "").trim().slice(0, 60);
    if (helper.length < 2) return Response.json({ error: "Add your name so the leader knows who called." }, { status: 400 });
    const note = [`Logged by ${helper} for ${p.by}.`, (body.note ?? "").trim().slice(0, 500)].filter(Boolean).join(" ");
    try {
      await writeLog({ contactId: p.c, outcome, disposition, callBackAt: disposition === "call_back_later" ? body.callBackAt : undefined, channel: meta.channel, callerId: "helper", note });
    } catch (e) {
      return Response.json({ error: (e as Error).message }, { status: 502 });
    }
    await recordLinkEvent(p.t, p.c, "handoff_logged", helper);
    refresh();
    return Response.json({ ok: true });
  }

  return Response.json({ error: "Unknown action." }, { status: 400 });
}

async function writeLog(log: Record<string, unknown> & { contactId: string }) {
  if (!outreachWired() || !isObjectId(log.contactId)) return;
  await outreachFetch("/api/outreach/logs", { method: "POST", body: { ...log, at: new Date().toISOString() } });
}

function refresh() {
  revalidateTag("outreach", "max");
  for (const p of ["/contacts", "/contacts/calls", "/follow-ups", "/dashboard", "/outreach"]) revalidatePath(p);
}
