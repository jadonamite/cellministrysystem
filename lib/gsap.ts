"use client";

import gsap from "gsap";

// One easing for the whole app: a long, soft landing rather than a snap.
gsap.defaults({ ease: "expo.out", duration: 0.9 });

export { gsap };

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Where the last tap or click landed, so pop-ups can grow out of it.
let press: { x: number; y: number; t: number } | null = null;

export function rememberPress(e: PointerEvent) {
  press = { x: e.clientX, y: e.clientY, t: performance.now() };
}

export function pressOrigin() {
  if (press && performance.now() - press.t < 1500) return press;
  const el = typeof document !== "undefined" ? (document.activeElement as HTMLElement | null) : null;
  if (el && el !== document.body) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, t: 0 };
  }
  return null;
}
