"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/utils";
import { activeHref, navFor, type NavUnit } from "./nav-items";

// Phones: the tab bar sits on the frame below the paper panel. Current tab is a cream pill.
export function BottomNav({ role, unit }: { role?: string; unit?: NavUnit }) {
  const pathname = usePathname();
  const items = navFor(role, unit);
  const current = activeHref(pathname, items);
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 bg-sidebar text-sidebar-foreground md:hidden">
      <div
        className="grid gap-1 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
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
                "flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl px-1 text-[0.75rem] font-medium transition-colors duration-150",
                active ? "bg-sidebar-foreground text-[#0B1030]" : "text-sidebar-foreground/72 hover:text-sidebar-foreground",
              )}
            >
              <Icon name={item.icon} className={cn("size-6", active && "text-band")} />
              <span className="leading-tight whitespace-nowrap">{item.short}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
