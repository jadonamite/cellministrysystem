"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { spring } from "@/lib/motion";
import { prefersReducedMotion } from "@/lib/gsap";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const isDark = mounted && resolvedTheme === "dark";

  // The new theme spreads as a circle from the button across the screen.
  function toggle(e: React.MouseEvent<HTMLButtonElement>) {
    const next = resolvedTheme === "dark" ? "light" : "dark";
    const apply = () => {
      const root = document.documentElement;
      root.classList.remove("light", "dark");
      root.classList.add(next);
      root.style.colorScheme = next;
      setTheme(next);
    };
    if (!document.startViewTransition || prefersReducedMotion()) return apply();
    const r = e.currentTarget.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    // Dark grows out of the toggle; light pulls the dark back into it, the same path in reverse.
    const toDark = next === "dark";
    const root = document.documentElement;
    root.dataset.themeSweep = toDark ? "in" : "out";
    const t = document.startViewTransition(apply);
    t.ready.then(() => {
      const path = [`circle(0px at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`];
      root.animate(
        { clipPath: toDark ? path : [...path].reverse() },
        { duration: 900, easing: "cubic-bezier(0.65, 0, 0.35, 1)", pseudoElement: toDark ? "::view-transition-new(root)" : "::view-transition-old(root)" },
      );
    });
    t.finished.finally(() => delete root.dataset.themeSweep);
  }

  return (
    <button
      type="button"
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={toggle}
      className="relative flex size-11 cursor-pointer items-center justify-center overflow-hidden glass rounded-full text-label-2 transition-colors hover:text-foreground"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={isDark ? "sun" : "moon"}
          initial={{ rotate: -90, scale: 0, opacity: 0 }}
          animate={{ rotate: 0, scale: 1, opacity: 1 }}
          exit={{ rotate: 90, scale: 0, opacity: 0 }}
          transition={spring}
        >
          <Icon name={isDark ? "sun" : "moon"} className="size-5" />
        </motion.span>
      </AnimatePresence>
    </button>
  );
}
