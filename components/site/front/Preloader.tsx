"use client";
import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";

// The opening. A dot in the dark grows into a portrait card while the zone's photos stack onto it one
// by one; the stack then travels down to rest on the bottom edge and the others fan out from behind it
// into a row; the row sinks away as the page rises in.
const SLOTS = 5;

export function Preloader({ photos, ready, onDone }: { photos: string[]; ready: boolean; onDone?: () => void }) {
  const [done, setDone] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const readyRef = useRef(ready);
  const doneRef = useRef(onDone);
  useEffect(() => {
    readyRef.current = ready;
    doneRef.current = onDone;
  }, [ready, onDone]);

  const stack = photos.slice(0, 6);
  const row = Array.from({ length: SLOTS }, (_, i) => photos[(stack.length + i) % Math.max(photos.length, 1)]);

  useEffect(() => {
    const r = root.current!;
    document.documentElement.style.overflow = "hidden";
    const W = window.innerWidth, H = window.innerHeight;
    const phone = W < 700;
    const w1 = phone ? W * 0.34 : Math.min(W * 0.15, 220), h1 = w1 * 1.3;
    const w2 = phone ? W * 0.46 : Math.min(W * 0.2, 300), h2 = Math.min(H * 0.42, w2 * 1.35);
    const gap = 8;
    const pile = r.querySelector<HTMLElement>(".pl-pile")!;
    const cards = gsap.utils.toArray<HTMLElement>(".pl-card", r);
    const fans = gsap.utils.toArray<HTMLElement>(".pl-fan", r);

    gsap.set(pile, { left: W / 2, top: H / 2, xPercent: -50, yPercent: -50, width: 6, height: 8 });
    gsap.set(cards, { clipPath: "inset(100% 0% 0% 0%)" });
    gsap.set(fans, { left: W / 2, top: H - h2 / 2, xPercent: -50, yPercent: -50, width: w2, height: h2, autoAlpha: 0 });

    const tl = gsap.timeline();
    tl.to(pile, { width: w1, height: h1, duration: 2.4, ease: "power2.inOut" }, 0.25);
    cards.forEach((c, i) => {
      // each new photo wipes up over the last; the one beneath settles a little lower and smaller
      tl.to(c, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.5, ease: "power3.out" }, 0.3 + i * 0.36);
      if (i > 0) tl.to(cards.slice(0, i), { y: 3, scale: 0.985, duration: 0.5, ease: "power3.out" }, 0.3 + i * 0.36);
    });
    // hold the full stack for a beat before it travels
    tl.to({}, { duration: 0.35 });

    let leaving = false;
    const leave = () => {
      if (leaving) return;
      leaving = true;
      const out = gsap.timeline({
        onComplete: () => {
          document.documentElement.style.overflow = "";
          setDone(true);
        },
      });
      // travel: the stack drops to rest on the bottom edge, growing as it comes
      out.to(pile, { top: H - h2 / 2, width: w2, height: h2, duration: 0.95, ease: "power3.inOut" });
      // fan: the others slide out from behind it into a row across the screen
      out.set(fans, { autoAlpha: 1 }, ">-0.05");
      fans.forEach((f, i) => {
        const mid = (SLOTS - 1) / 2;
        const k = (i < mid ? i : i + 1) - mid;
        out.to(f, { x: k * (w2 + gap), duration: 0.9, ease: "power3.out" }, "<");
      });
      // the page rises in while the row sinks away and the dark lifts
      out.add(() => doneRef.current?.(), "+=0.15");
      out.to([pile, ...fans], { y: h2 + 48, duration: 0.8, ease: "power3.in", stagger: { each: 0.05, from: "center" } }, "<");
      out.to(r, { backgroundColor: "rgba(0,0,0,0)", duration: 0.7, ease: "power1.inOut" }, "<0.2");
    };
    const wait = window.setInterval(() => {
      if (tl.progress() === 1 && readyRef.current) {
        window.clearInterval(wait);
        leave();
      }
    }, 50);

    return () => {
      window.clearInterval(wait);
      tl.kill();
      document.documentElement.style.overflow = "";
    };
  }, []);

  if (done) return null;
  return (
    <div ref={root} className="preloader" role="status" aria-label="Loading BLWZONEG">
      {/* the centre slot is the stack itself; the others fan out from behind it */}
      {row.map((src, i) => (
        i === (SLOTS - 1) / 2 ? null : (
          <div key={`fan-${i}`} className="pl-fan">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" />
          </div>
        )
      ))}
      <div className="pl-pile">
        {stack.map((src, i) => (
          <div key={`card-${i}`} className="pl-card" style={{ zIndex: i + 1 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" />
          </div>
        ))}
      </div>
    </div>
  );
}
