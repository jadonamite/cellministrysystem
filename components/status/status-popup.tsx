"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import Image from "next/image";
import badge from "@/public/images/blw-badge.png";
import { Icon } from "@/components/icons";
import { PillButton } from "@/components/ui/kit/PillButton";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

export type Status =
  | { kind: "working"; title: string; line?: string }
  | { kind: "done" | "failed"; title: string; line?: string; action?: { label: string; onClick: () => void } };

type Result = { ok: boolean; error?: string };
type RunCopy = { working: string; done: string | ((r: Result) => string); line?: (r: Result) => string | undefined };

const StatusContext = createContext<{
  show: (s: Status | null) => void;
  run: <R extends Result>(copy: RunCopy, work: () => Promise<R>, onFail?: { label: string; onClick: () => void }) => Promise<R | null>;
} | null>(null);

export function useStatus() {
  const ctx = useContext(StatusContext);
  if (!ctx) throw new Error("useStatus must be used inside StatusProvider");
  return ctx;
}

// One popup for a big action's three moments: working (the badge with a turning ring, can't be
// dismissed), done (a gold tick) and failed (a red mark, with the reason).
export function StatusProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status | null>(null);
  const working = status?.kind === "working";

  const run = useCallback(async <R extends Result>(copy: RunCopy, work: () => Promise<R>, onFail?: { label: string; onClick: () => void }) => {
    setStatus({ kind: "working", title: copy.working });
    try {
      const r = await work();
      if (r.ok) setStatus({ kind: "done", title: typeof copy.done === "function" ? copy.done(r) : copy.done, line: copy.line?.(r) });
      else setStatus({ kind: "failed", title: "That didn't go through", line: r.error ?? "Try again in a moment.", action: onFail });
      return r;
    } catch {
      setStatus({ kind: "failed", title: "That didn't go through", line: "Check your connection and try again.", action: onFail });
      return null;
    }
  }, []);

  return (
    <StatusContext.Provider value={{ show: setStatus, run }}>
      {children}
      <Dialog open={status !== null} onOpenChange={(o) => { if (!o && !working) setStatus(null); }}>
        <DialogContent
          showClose={!working}
          className="max-w-[22rem] justify-items-center gap-4 text-center"
          onEscapeKeyDown={(e) => { if (working) e.preventDefault(); }}
          onPointerDownOutside={(e) => { if (working) e.preventDefault(); }}
          onInteractOutside={(e) => { if (working) e.preventDefault(); }}
        >
          {status && (
            <>
              <StatusMark kind={status.kind} />
              <div className="space-y-1.5" role={status.kind === "failed" ? "alert" : "status"} aria-live="polite">
                <DialogTitle className="text-[1.1875rem]">{status.title}</DialogTitle>
                {status.line ? (
                  <DialogDescription className="text-label-2 text-[0.875rem]">{status.line}</DialogDescription>
                ) : (
                  <DialogDescription className="sr-only">{status.title}</DialogDescription>
                )}
              </div>
              {!working && (
                <div className="flex w-full flex-col gap-2 pt-1">
                  {status.kind === "failed" && status.action && (
                    <PillButton className="w-full" onClick={() => { const a = status.action!; setStatus(null); a.onClick(); }}>
                      {status.action.label}
                    </PillButton>
                  )}
                  <PillButton
                    className="w-full"
                    chip={false}
                    variant={status.kind === "failed" && status.action ? "ghost" : "solid"}
                    onClick={() => setStatus(null)}
                  >
                    Close
                  </PillButton>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </StatusContext.Provider>
  );
}

function StatusMark({ kind }: { kind: Status["kind"] }) {
  return (
    <div className="relative grid size-24 place-items-center">
      <svg viewBox="0 0 96 96" className={kind === "working" ? "status-ring absolute inset-0" : "absolute inset-0"} aria-hidden>
        <circle cx="48" cy="48" r="44" fill="none" stroke="var(--border)" strokeWidth="4" />
        {kind === "working" && (
          <circle cx="48" cy="48" r="44" fill="none" stroke="var(--gold)" strokeWidth="4" strokeLinecap="round" strokeDasharray="70 207" />
        )}
        {kind === "done" && <circle cx="48" cy="48" r="44" fill="none" stroke="var(--gold)" strokeWidth="4" />}
        {kind === "failed" && <circle cx="48" cy="48" r="44" fill="none" stroke="var(--destructive)" strokeWidth="4" />}
      </svg>
      <Image src={badge} alt="" width={72} height={72} className="size-18 rounded-full" />
      {kind !== "working" && (
        <span
          className={`absolute -right-0.5 -bottom-0.5 grid size-9 place-items-center rounded-full ring-4 ring-background dark:ring-card ${
            kind === "done" ? "bg-gold text-[#0B1030]" : "bg-destructive text-white"
          }`}
          aria-hidden
        >
          <Icon name={kind === "done" ? "check" : "close"} className="size-4.5" />
        </span>
      )}
    </div>
  );
}
