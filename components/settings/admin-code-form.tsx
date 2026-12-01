"use client";

import { useRef, useTransition } from "react";
import { useStatus } from "@/components/status/status-popup";
import { Spinner } from "@/components/icons";
import { changeAdminCode, type AdminCodeResult } from "@/app/(app)/settings/actions";

/** Admin: change the shared access code used to sign in to the dashboard. */
export function AdminCodeForm() {
  const [pending, startTransition] = useTransition();
  const status = useStatus();
  const formRef = useRef<HTMLFormElement>(null);

  function action(form: FormData) {
    startTransition(async () => {
      const r = await status.run<AdminCodeResult & { ok: boolean }>(
        { working: "Changing the access code", done: "Access code changed", line: () => "Every admin signs in with the new code from now on." },
        async () => { const res = await changeAdminCode({}, form); return { ...res, ok: Boolean(res.ok) }; },
      );
      if (r?.ok) formRef.current?.reset();
    });
  }

  return (
    <div className="card-soft bg-card space-y-4 rounded-3xl p-5 sm:p-6">
      <div>
        <h2 className="text-base font-bold">Admin access code</h2>
        <p className="text-muted-foreground mt-0.5 text-xs">
          The shared code admins type to sign in. Changing it takes effect
          immediately for everyone.
        </p>
      </div>
      <form ref={formRef} action={action} className="flex flex-wrap gap-2.5">
        <input
          name="code"
          type="password"
          autoComplete="off"
          minLength={4}
          placeholder="New access code"
          className="border border-input bg-card placeholder:text-label-3 focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:border-ring h-11 flex-1 rounded-full px-4 text-sm font-medium outline-none sm:min-w-56"
        />
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-[0.875rem] font-medium text-primary-foreground transition-colors duration-150 hover:bg-band hover:text-white disabled:pointer-events-none disabled:opacity-45 cursor-pointer"
        >
          {pending && <Spinner className="size-3.5 animate-spin" />}
          {pending ? "Saving…" : "Update code"}
        </button>
      </form>
    </div>
  );
}
