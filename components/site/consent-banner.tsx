"use client";

import { useState, useSyncExternalStore } from "react";
import { PillButton } from "@/components/ui/kit/PillButton";
import "./front/consent.css";

const KEY = "cm-cookie-notice";

// Cookies are only set after a leader signs in, with no tracking, so this is a notice to acknowledge.
const noop = () => () => {};

function readSeen() {
  try {
    return !!localStorage.getItem(KEY);
  } catch {
    return false;
  }
}

export function ConsentBanner() {
  // the server renders it closed; the browser opens it until the notice is acknowledged
  const seen = useSyncExternalStore(noop, readSeen, () => true);
  const [dismissed, setDismissed] = useState(false);
  if (seen || dismissed) return null;

  function dismiss() {
    try {
      localStorage.setItem(KEY, new Date().toISOString());
    } catch {}
    setDismissed(true);
  }

  return (
    <section className="consent" aria-label="Cookie notice">
      <p>
        Cookies here are only set when a leader signs in, to keep them signed in and remember their
        settings. No tracking, no ads. <a href="/cookies">Cookie policy</a>
      </p>
      <div className="consent-actions">
        <PillButton chip={false} onClick={dismiss}>Got it</PillButton>
      </div>
    </section>
  );
}
