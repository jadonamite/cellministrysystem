"use client";
import { useEffect, useRef } from "react";

// A single word sized so it spans the screen from edge to edge, less the gutter. On phones phoneScale
// can blow it up past the edges.
export function FitWord({ text, className, gutter = 32, phoneGutter = 16, phoneScale = 1 }: { text: string; className?: string; gutter?: number; phoneGutter?: number; phoneScale?: number }) {
  const box = useRef<HTMLParagraphElement>(null);
  const word = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = box.current, w = word.current;
    if (!el || !w) return;
    const fit = () => {
      el.style.fontSize = "100px";
      const phone = window.innerWidth < 600;
      const g = phone ? phoneGutter : gutter;
      el.style.fontSize = `${((100 * (el.clientWidth - g * 2)) / w.getBoundingClientRect().width) * (phone ? phoneScale : 1)}px`;
    };
    fit();
    document.fonts?.ready.then(fit);
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [gutter, phoneGutter, phoneScale]);
  return <p ref={box} className={className} aria-hidden="true"><span ref={word}>{text}</span></p>;
}
