"use client";

import { useLayoutEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";

/** Shows a figure that rolls up to its value, and rolls from the old value when it changes. */
export function Count({ value, className }: { value: number | string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  const text = String(value);
  const m = text.match(/^(\D*)([\d,]+(?:\.\d+)?)(.*)$/);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !m) return;
    const target = Number(m[2].replace(/,/g, ""));
    const decimals = (m[2].split(".")[1] ?? "").length;
    const fmt = (n: number) => m[1] + n.toLocaleString("en-GB", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + m[3];
    if (prefersReducedMotion()) {
      el.textContent = fmt(target);
      shown.current = target;
      return;
    }
    const o = { n: shown.current };
    const tween = gsap.to(o, {
      n: target,
      duration: 1.4,
      ease: "expo.out",
      onUpdate: () => {
        shown.current = o.n;
        el.textContent = fmt(o.n);
      },
    });
    return () => {
      tween.kill();
    };
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps

  return <span ref={ref} className={className}>{text}</span>;
}
