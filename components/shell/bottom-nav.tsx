"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { glideTo } from "@/lib/motion";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/utils";
import { activeHref, dockFor, type NavUnit } from "./nav-items";

// Phones: a floating glass dock above the page. The current tab sits on a raised pill.
export function BottomNav({ role, unit }: { role?: string; unit?: NavUnit }) {
  const pathname = usePathname();
  const items = dockFor(role, unit);
  // Follow-ups lives under Roster on the dock.
  const current = activeHref(pathname.startsWith("/follow-ups") ? "/contacts" : pathname, items);
  return (
    <nav aria-label="Main" className="glass dock fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 rounded-[28px] text-sidebar-foreground md:hidden">
      <div
        className="grid gap-1 p-2"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
      >
        {items.map((item) => {
          const active = item.href === current;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              aria-label={item.label}
              className={cn(
                "relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl px-1 text-[0.75rem] font-medium transition-colors duration-500",
                active ? "text-nav-pill-foreground" : "text-sidebar-foreground/72 hover:text-sidebar-foreground",
              )}
            >
              {active && <motion.span layoutId="tab-pill" transition={glideTo} className="absolute inset-0 rounded-2xl bg-nav-pill shadow-[var(--nav-pill-shadow)]" aria-hidden />}
              <Icon name={item.icon} className={cn("relative size-6", active && "text-band")} />
              <span className="relative leading-tight whitespace-nowrap">{item.short}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
