"use client";
import { useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import { Hero } from "@/components/site/hero";
import { Preloader } from "./Preloader";

// The opening, then the photo hero. Smooth scrolling starts once the opening has finished.
export function FrontPage() {
  const [reduced, setReduced] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);
  const [opened, setOpened] = useState(false);
  const lenis = useRef<Lenis | null>(null);

  useEffect(() => {
    const q = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(q.matches);
    on();
    q.addEventListener("change", on);
    return () => q.removeEventListener("change", on);
  }, []);

  // Ready once the stage photo is loaded, or after 8 seconds at most.
  useEffect(() => {
    let live = true;
    const done = () => live && setReady(true);
    const img = document.querySelector<HTMLImageElement>("header img");
    if (img?.complete) done();
    else img?.addEventListener("load", done, { once: true });
    const t = setTimeout(done, 8000);
    return () => { live = false; clearTimeout(t); };
  }, [reduced]);

  useEffect(() => {
    if (reduced !== false) return;
    window.history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    const l = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, anchors: true, autoRaf: true });
    lenis.current = l;
    l.stop();
    return () => { l.destroy(); lenis.current = null; };
  }, [reduced]);

  useEffect(() => { if (reduced) setOpened(true); }, [reduced]);
  useDecodeHeadings(opened);
  useBackgroundShift();

  const open = () => { lenis.current?.start(); setOpened(true); };

  return (
    <>
      {reduced === false && <Preloader ready={ready} onDone={open} />}
      <Hero opened={opened} />
    </>
  );
}

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

// Section headings scramble through random characters, then settle left to right as they come into view.
function useDecodeHeadings(on: boolean) {
  useEffect(() => {
    if (!on || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const heads = Array.from(document.querySelectorAll<HTMLElement>("section h2.display"));
    const frames: number[] = [];
    const run = (h: HTMLElement) => {
      h.setAttribute("aria-label", h.textContent ?? "");
      const walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
      const nodes: { n: Text; text: string }[] = [];
      while (walker.nextNode()) nodes.push({ n: walker.currentNode as Text, text: walker.currentNode.textContent ?? "" });
      const total = nodes.reduce((a, x) => a + x.text.length, 0);
      const start = performance.now(), dur = 700 + total * 18;
      const tick = (now: number) => {
        const settled = Math.floor(((now - start) / dur) * total);
        let i = 0;
        for (const { n, text } of nodes) {
          n.textContent = Array.from(text, (c) => (i++ < settled || c === " " || c === " ") ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0]).join("");
        }
        if (settled < total) frames.push(requestAnimationFrame(tick));
        else for (const { n, text } of nodes) n.textContent = text;
      };
      frames.push(requestAnimationFrame(tick));
    };
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { io.unobserve(e.target); run(e.target as HTMLElement); }
    }, { rootMargin: "0px 0px -20% 0px" });
    heads.forEach((h) => io.observe(h));
    return () => { io.disconnect(); frames.forEach(cancelAnimationFrame); };
  }, [on]);
}

// Page colour per section: cream, a cool blue tint, a warm gold tint, a magenta blush, then cream again.
const SHIFT: Record<string, string> = {
  "join-us": "#f6ebde",
  excerpts: "#e2e7f8",
  "listen-in": "#f5e6bf",
  "live-event": "#f4dfe9",
  gallery: "#f6ebde",
};

// The page colour changes to the section that crosses the middle of the screen.
function useBackgroundShift() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".site-root");
    const targets = Object.keys(SHIFT).map((id) => document.getElementById(id)).filter((el): el is HTMLElement => !!el);
    if (!root || !targets.length) return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) root.style.setProperty("--page-bg", SHIFT[e.target.id]);
    }, { rootMargin: "-50% 0px -50% 0px" });
    targets.forEach((t) => io.observe(t));
    return () => { io.disconnect(); root.style.removeProperty("--page-bg"); };
  }, []);
}
