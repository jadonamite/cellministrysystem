"use client";
import { useEffect, useRef, useState } from "react";

// The only opening: the gold ring draws on midnight, then opens past the screen edges onto the page.
const DRAW = 1.4, OPEN = 1.1;
const ease = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

export function Preloader({ ready, onDone }: { ready: boolean; onDone?: () => void }) {
  const [done, setDone] = useState(false);
  const hole = useRef<SVGCircleElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const word = useRef<SVGTextElement>(null);
  const readyRef = useRef(ready);
  readyRef.current = ready;
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    document.documentElement.style.overflow = "hidden";
    const start = performance.now();
    let openAt = 0, raf = 0;
    const tick = (now: number) => {
      const W = window.innerWidth, H = window.innerHeight, r0 = Math.min(W, H) * 0.14;
      const t = (now - start) / 1000;
      const c = ring.current, h = hole.current, w = word.current;
      if (!c || !h || !w) { raf = requestAnimationFrame(tick); return; }
      for (const el of [c, h]) { el.setAttribute("cx", String(W / 2)); el.setAttribute("cy", String(H / 2)); }
      w.setAttribute("x", String(W / 2)); w.setAttribute("y", String(H / 2));
      const len = 2 * Math.PI * r0;
      c.setAttribute("r", String(r0));
      c.style.strokeDasharray = `${len}`;
      c.style.strokeDashoffset = `${len * (1 - ease(t / DRAW))}`;
      w.style.opacity = String(ease((t - 0.5) / 0.6));
      if (t >= DRAW + 0.2 && readyRef.current && !openAt) openAt = now;
      if (openAt) {
        const u = (now - openAt) / 1000 / OPEN;
        const reach = Math.hypot(W, H) / 2 / r0;
        const s = 1 + (reach - 1) * Math.pow(Math.min(1, u), 3);
        h.setAttribute("r", String(r0 * s * 0.98));
        c.setAttribute("r", String(r0 * s));
        c.style.strokeDashoffset = "0";
        c.style.opacity = String(1 - ease((u - 0.3) / 0.7));
        w.style.opacity = String(1 - ease(u / 0.25));
        if (u >= 1) { finish(); return; }
      }
      raf = requestAnimationFrame(tick);
    };
    const finish = () => {
      document.documentElement.style.overflow = "";
      setDone(true);
      doneRef.current?.();
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); document.documentElement.style.overflow = ""; };
  }, []);

  if (done) return null;
  return (
    <div className="preloader" role="status" aria-label="Loading BLWZONEG">
      <svg width="100%" height="100%">
        <defs>
          <mask id="pl-hole" maskUnits="userSpaceOnUse" x="-100000" y="-100000" width="200000" height="200000">
            <rect x="-100000" y="-100000" width="200000" height="200000" fill="white" />
            <circle ref={hole} r="0" fill="black" />
          </mask>
        </defs>
        <rect width="100%" height="100%" className="pl-ground" mask="url(#pl-hole)" />
        <text ref={word} className="pl-word" textAnchor="middle" dominantBaseline="central" style={{ opacity: 0 }}>ZONE G</text>
        <circle ref={ring} className="pl-ring" r="0" fill="none" />
      </svg>
    </div>
  );
}
