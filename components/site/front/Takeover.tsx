"use client";
import { useEffect, useRef, type ReactNode } from "react";

// The last section holds still once its bottom reaches the screen, and the footer rises over it.
export function Takeover({ under, over }: { under: ReactNode; over: ReactNode }) {
  const held = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = held.current;
    if (!el) return;
    const place = () => el.style.setProperty("--hold-top", `${Math.min(0, window.innerHeight - el.offsetHeight)}px`);
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    window.addEventListener("resize", place);
    return () => { ro.disconnect(); window.removeEventListener("resize", place); };
  }, []);
  return (
    <div className="takeover">
      <div ref={held} className="takeover-under">{under}</div>
      <div className="takeover-over">{over}</div>
    </div>
  );
}
