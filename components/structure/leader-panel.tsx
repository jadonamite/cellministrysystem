"use client";

import { useState, useTransition } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { PillButton } from "@/components/ui/kit/PillButton";
import { Icon } from "@/components/icons";
import { ShareLink } from "@/components/share/share-link";
import { useStatus } from "@/components/status/status-popup";
import { addLeaderAction, removeLeaderAction } from "@/app/(app)/teams/actions";
import { Field, FormError, inputCls } from "./fields";

/**
 * Who leads this unit and how they sign in. A cell leader gets a 4-digit PIN; a senior cell leader or
 * higher gets a password, since they can see the whole branch.
 */
export function LeaderPanel({
  unit,
  leader,
  credential,
  canEdit,
  signInPath,
}: {
  unit: { id: string; name: string };
  leader: { id: string; name: string; phone: string } | null;
  credential: "pin" | "password";
  canEdit: boolean;
  signInPath: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [secret, setSecret] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();
  const status = useStatus();
  const pin = credential === "pin";

  function save() {
    setError(null);
    if (name.trim().length < 2) return setError("Enter the leader's name.");
    if (phone.replace(/\D/g, "").length < 10) return setError("Enter their phone number.");
    if (pin ? !/^\d{4}$/.test(secret) : secret.length < 8)
      return setError(pin ? "The PIN is 4 digits." : "The password needs at least 8 characters.");
    setOpen(false);
    start(async () => {
      const r = await status.run(
        {
          working: "Saving the leader",
          done: `${name.trim()} leads ${unit.name}`,
          line: () => `They sign in with their name and the ${pin ? "PIN" : "password"} you set. Send it to them privately.`,
        },
        () => addLeaderAction({ unitId: unit.id, name, phone, secret }),
        { label: "Back to the form", onClick: () => setOpen(true) }
      );
      if (r?.ok) {
        setName("");
        setPhone("");
        setSecret("");
      }
    });
  }

  function remove() {
    if (!leader) return;
    start(async () => {
      await status.run(
        { working: `Removing ${leader.name}`, done: `${leader.name} no longer leads ${unit.name}`, line: () => "Their sign-in stops working now." },
        () => removeLeaderAction(leader.id)
      );
    });
  }

  return (
    <section className="grid gap-3 rounded-3xl bg-card p-6 sm:p-6" aria-labelledby="leader-h">
      <h2 id="leader-h" className="text-[0.8125rem] font-medium text-label-2">Leader</h2>
      {leader ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[1.0625rem] font-semibold">{leader.name}</p>
            <p className="text-[0.8125rem] text-label-2 tabular-nums">{leader.phone} · signs in with a {pin ? "PIN" : "password"}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {signInPath && <ShareLink path={signInPath} title={`Sign in to ${unit.name}`} text={`Your sign-in link for ${unit.name}.`} label="Sign-in link" />}
            {canEdit && (
              <button type="button" onClick={remove} className="inline-flex min-h-11 items-center rounded-full px-4 text-[0.875rem] font-medium text-label-2 hover:text-destructive">
                Remove leader
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[0.9375rem] text-label-2">Nobody leads {unit.name} yet.</p>
          {canEdit && (
            <PillButton onClick={() => setOpen(true)} mark={<Icon name="user-plus" className="size-4" />}>
              Set the leader
            </PillButton>
          )}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[24rem] gap-6">
          <div className="space-y-1">
            <DialogTitle className="text-[1.1875rem]">Leader of {unit.name}</DialogTitle>
            <DialogDescription className="text-[0.875rem] text-label-2">
              They manage {unit.name} and everything under it, the way the admin manages the zone.
            </DialogDescription>
          </div>
          <Field label="Name">
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoFocus />
          </Field>
          <Field label="Phone">
            <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="off" />
          </Field>
          <Field label={pin ? "4-digit PIN" : "Password"} hint={pin ? "Cell leaders sign in on their phone with a PIN." : "Leaders above a cell use a password of 8 characters or more."}>
            <input
              className={inputCls}
              value={secret}
              onChange={(e) => setSecret(pin ? e.target.value.replace(/\D/g, "").slice(0, 4) : e.target.value)}
              type="password"
              inputMode={pin ? "numeric" : undefined}
              autoComplete="new-password"
              onKeyDown={(e) => e.key === "Enter" && save()}
            />
          </Field>
          <FormError text={error} />
          <PillButton className="w-full" onClick={save}>Save leader</PillButton>
        </DialogContent>
      </Dialog>
    </section>
  );
}
