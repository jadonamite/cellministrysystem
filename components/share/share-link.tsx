"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/utils";

// Opens the phone's share sheet (WhatsApp, SMS) with a link, or copies it where there is none.
export function ShareLink({
  path,
  title,
  text,
  label,
  className,
  compact = false,
}: {
  path: string;
  title: string;
  text: string;
  label: string;
  className?: string;
  compact?: boolean;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  async function share() {
    const url = new URL(path, window.location.origin).toString();
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setState("copied");
      setTimeout(() => setState("idle"), 2400);
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return;
      setState("failed");
    }
  }

  const said = state === "copied" ? "Link copied" : state === "failed" ? "Couldn't copy" : label;
  return (
    <button
      type="button"
      onClick={share}
      aria-label={compact ? label : undefined}
      title={compact ? label : undefined}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-border bg-card text-[0.8125rem] font-medium text-foreground transition-colors hover:bg-muted",
        compact ? "min-w-11" : "px-4",
        className,
      )}
    >
      <Icon name={state === "copied" ? "check" : "link"} className="size-4" />
      {compact ? <span className="sr-only" aria-live="polite">{said}</span> : <span aria-live="polite">{said}</span>}
    </button>
  );
}
