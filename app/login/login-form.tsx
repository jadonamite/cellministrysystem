"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PillButton } from "@/components/ui/kit/PillButton";
import { GoldDot } from "@/components/site/front/GoldDot";
import { Icon, Spinner } from "@/components/icons";
import { cn } from "@/lib/utils";
import { useBrowserValue } from "@/lib/use-browser-value";
import { adminLogin, callerLogin, type LoginResult } from "./actions";

type RosterCaller = { id: string; name: string; credential: "pin" | "password" };

const initial: LoginResult = {};
const SAVED = "cm-last-leader";

// The leader who last signed in on this phone, so they only need their PIN next time.
function readSaved(): string | null {
  try { return localStorage.getItem(SAVED); } catch { return null; }
}
function save(id: string) {
  try { localStorage.setItem(SAVED, id); } catch { /* private mode: nothing to remember */ }
}
function forget() {
  try { localStorage.removeItem(SAVED); } catch { /* nothing saved */ }
}

// Four round PIN boxes. Typing moves forward, backspace moves back, pasting fills all four.
function PinInput({ value, onChange }: { value: string; onChange: (val: string) => void }) {
  const refs = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)];
  const digits = [0, 1, 2, 3].map((i) => value[i] || "");

  const fill = (raw: string) => {
    const clean = raw.replace(/\D/g, "").slice(0, 4);
    onChange(clean);
    refs[Math.min(clean.length, 3)]?.current?.focus();
  };

  const change = (i: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, "");
    if (raw.length > 1) return fill(raw);
    const next = [...digits];
    next[i] = raw;
    onChange(next.join(""));
    if (raw && i < 3) refs[i + 1]?.current?.focus();
  };

  const key = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) refs[i - 1]?.current?.focus();
    else if (e.key === "ArrowLeft" && i > 0) refs[i - 1]?.current?.focus();
    else if (e.key === "ArrowRight" && i < 3) refs[i + 1]?.current?.focus();
  };

  return (
    <div className="flex justify-center gap-3">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={refs[i]}
          type="password"
          inputMode="numeric"
          autoComplete="one-time-code"
          aria-label={`PIN digit ${i + 1} of 4`}
          maxLength={1}
          value={d}
          onChange={(e) => change(i, e)}
          onKeyDown={(e) => key(i, e)}
          onPaste={(e) => { e.preventDefault(); fill(e.clipboardData.getData("text")); }}
          className={cn(
            "size-14 rounded-full border bg-card text-center text-[1.25rem] font-semibold text-foreground outline-none transition-colors duration-150 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30",
            d ? "border-foreground" : "border-input",
          )}
        />
      ))}
    </div>
  );
}

function ErrorLine({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <p role="alert" className="flex items-center justify-center gap-1.5 text-[0.8125rem] font-medium text-destructive">
      <Icon name="error" className="size-4" /> {text}
    </p>
  );
}

function SubmitPill({ pending, disabled, children }: { pending: boolean; disabled?: boolean; children: React.ReactNode }) {
  return (
    <PillButton type="submit" disabled={disabled || pending} className="w-full" mark={pending ? <Spinner className="size-3.5" /> : <GoldDot />}>
      {pending ? "Signing in…" : children}
    </PillButton>
  );
}

export function LoginForm({ roster, preselect }: { roster: RosterCaller[]; preselect?: string }) {
  const [adminState, adminAction, adminPending] = useActionState(adminLogin, initial);
  const [callerState, callerAction, callerPending] = useActionState(callerLogin, initial);
  const [tab, setTab] = useState<"caller" | "admin">("caller");
  const [picked, setCallerId] = useState("");
  const [pin, setPin] = useState("");
  const [forgotten, setForgotten] = useState(false);
  const pinRef = useRef<HTMLDivElement>(null);

  // A personal sign-in link wins; otherwise the leader this phone last signed in as.
  const savedId = useBrowserValue(readSaved, null);
  const wanted = preselect ?? savedId;
  const known = !forgotten && wanted ? roster.find((c) => c.id === wanted) ?? null : null;
  const callerId = known?.id ?? picked;
  const usesPassword = (known ?? roster.find((c) => c.id === callerId))?.credential === "password";
  const ready = usesPassword ? pin.length >= 8 : pin.length === 4;

  useEffect(() => {
    if (known) pinRef.current?.querySelector("input")?.focus();
  }, [known]);

  return (
    <Tabs value={tab} onValueChange={(v) => setTab(v as "caller" | "admin")} className="w-full gap-7">
      <TabsList className="grid h-12 w-full grid-cols-2">
        <TabsTrigger value="caller">Leader</TabsTrigger>
        <TabsTrigger value="admin">Admin</TabsTrigger>
      </TabsList>

      <TabsContent value="caller" className="mt-0">
        <form action={callerAction} onSubmit={() => save(callerId)} className="grid gap-7">
          <input type="hidden" name="callerId" value={callerId} />
          <input type="hidden" name="pin" value={pin} />

          {known ? (
            <div className="grid justify-items-center gap-1 text-center">
              <p className="text-[0.75rem] text-label-2">Welcome back</p>
              <p className="text-[1.1875rem] font-semibold">{known.name}</p>
              <button
                type="button"
                onClick={() => { forget(); setForgotten(true); setCallerId(""); setPin(""); }}
                className="min-h-11 px-3 text-[0.8125rem] text-label-2 underline-offset-4 hover:text-foreground hover:underline"
              >
                Not you? Choose your name
              </button>
            </div>
          ) : (
          <fieldset className="grid gap-3">
            <legend className="mb-3 px-1 text-[0.75rem] text-label-2">Your name</legend>
            {roster.length === 0 && (
              <p className="rounded-2xl bg-muted px-4 py-3 text-[0.8125rem] leading-normal text-label-2">
                No leaders are set up yet. The admin sets a leader on each unit in the Hierarchy Tree.
              </p>
            )}
            <div role="radiogroup" aria-label="Your name" className="flex max-h-40 flex-wrap gap-2 overflow-y-auto p-0.5">
              {roster.map((c) => {
                const on = callerId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => { setCallerId(c.id); setPin(""); }}
                    className={cn(
                      "min-h-11 cursor-pointer rounded-full border px-4 text-[0.875rem] font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      on ? "border-foreground bg-primary text-primary-foreground" : "border-input bg-card text-foreground hover:border-label-3",
                    )}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </fieldset>
          )}

          {usesPassword ? (
            <label className="grid gap-3" ref={pinRef as React.Ref<HTMLLabelElement>}>
              <span className="px-1 text-[0.75rem] text-label-2">Your password</span>
              <input
                type="password"
                autoComplete="current-password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="h-12 w-full rounded-full border border-input bg-card px-5 text-[0.9375rem] text-foreground outline-none transition-colors placeholder:text-label-3 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
              />
            </label>
          ) : (
            <div className="grid gap-3" ref={pinRef}>
              <p className="text-center text-[0.75rem] text-label-2">Your 4-digit PIN</p>
              <PinInput value={pin} onChange={setPin} />
            </div>
          )}

          <ErrorLine text={callerState.error} />
          <SubmitPill pending={callerPending} disabled={!callerId || !ready}>Sign in</SubmitPill>
        </form>
      </TabsContent>

      <TabsContent value="admin" className="mt-0">
        <form action={adminAction} className="grid gap-7">
          <label className="grid gap-3">
            <span className="px-1 text-[0.75rem] text-label-2">Access code</span>
            <input
              name="code"
              type="password"
              autoComplete="current-password"
              placeholder="Enter the access code"
              className="h-12 w-full rounded-full border border-input bg-card px-5 text-[0.9375rem] text-foreground outline-none transition-colors placeholder:text-label-3 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            />
          </label>
          <ErrorLine text={adminState.error} />
          <SubmitPill pending={adminPending}>Sign in as admin</SubmitPill>
        </form>
      </TabsContent>
    </Tabs>
  );
}
