"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { gsap, prefersReducedMotion, rememberPress } from "@/lib/gsap";

let lenis: Lenis | null = null;
// False until the first in-app navigation, so the server-rendered first page is never touched mid-hydration.
let navigated = false;

/** Rises a new page's blocks in one after another. Pages can mark blocks with data-rise. */
function rise(node: Element) {
  if (prefersReducedMotion() || !(node instanceof HTMLElement)) return;
  let targets: Element[] = Array.from(node.querySelectorAll("[data-rise]"));
  if (!targets.length) {
    let base: Element = node;
    while (base.children.length === 1) base = base.children[0];
    targets = Array.from(base.children).filter((c) => !c.hasAttribute("aria-hidden"));
  }
  targets = targets.slice(0, 14);
  if (!targets.length) return;
  gsap.fromTo(
    targets,
    { autoAlpha: 0, y: 32, filter: "blur(6px)" },
    { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 1.1, stagger: 0.07, clearProps: "transform,filter,opacity,visibility" },
  );
}

/**
 * Smooth wheel scrolling (Lenis on the GSAP clock) and page entrances. Touch keeps the phone's own
 * scrolling. Nothing moves for people who ask for reduced motion.
 */
export function SmoothRoot({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    window.addEventListener("pointerdown", rememberPress, { capture: true, passive: true });
    return () => window.removeEventListener("pointerdown", rememberPress, { capture: true });
  }, []);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const l = new Lenis({
      lerp: 0.09,
      allowNestedScroll: true,
      prevent: (n) => !!n.closest("[data-lenis-prevent],[role=dialog],[role=listbox],[role=menu]"),
    });
    lenis = l;
    const tick = (t: number) => l.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    // Pop-ups lock the page; Lenis stands still while they are open.
    const lock = new MutationObserver(() => (document.body.hasAttribute("data-scroll-locked") ? l.stop() : l.start()));
    lock.observe(document.body, { attributes: true, attributeFilter: ["data-scroll-locked"] });
    return () => {
      gsap.ticker.remove(tick);
      lock.disconnect();
      l.destroy();
      lenis = null;
    };
  }, []);

  // The router moves the window itself on navigation; keep Lenis in step with it.
  useEffect(() => {
    const id = requestAnimationFrame(() => lenis?.scrollTo(window.scrollY, { immediate: true, force: true }));
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  const first = useRef(pathname);
  useLayoutEffect(() => {
    if (pathname !== first.current) navigated = true;
  }, [pathname]);

  // A page (or its loading skeleton) arriving in the slot rises in.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const watch = new MutationObserver((records) => {
      if (!navigated) return;
      for (const r of records) r.addedNodes.forEach((n) => n.nodeType === 1 && rise(n as Element));
    });
    watch.observe(el, { childList: true });
    return () => watch.disconnect();
  }, []);

  return <div ref={ref} className="contents">{children}</div>;
}
