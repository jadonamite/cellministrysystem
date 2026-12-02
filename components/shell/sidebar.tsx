"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { glideTo } from "@/lib/motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import badge from "@/public/images/blw-badge.png";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/utils";
import { activeHref, homeFor, isActive, navFor } from "./nav-items";
import { logout } from "@/app/login/actions";

interface Props {
  identity?: { role: string; name?: string; unit?: { id: string; name: string } | null } | null;
}

// The sidebar sits on the midnight frame, beside the paper panel. Current page is a cream pill.
export function Sidebar({ identity }: Props) {
  const pathname = usePathname();
  const items = navFor(identity?.role, identity?.unit);
  const current = activeHref(pathname, items);

  return (
    <aside className="raised fixed inset-y-3 left-2 z-40 hidden w-[3.5rem] flex-col rounded-[28px] text-sidebar-foreground md:flex lg:left-3 lg:w-[14.25rem]">
      <Link href={homeFor(identity?.role, identity?.unit)} className="flex min-h-11 items-center gap-3 px-2 pt-6 pb-6 lg:px-4" aria-label="Cell Ministry home">
        <Image src={badge} alt="" width={36} height={36} className="size-9 shrink-0 rounded-full" />
        <span className="hidden lg:block">
          <span className="display block text-[0.875rem] tracking-[0.02em] whitespace-nowrap">Cell Ministry</span>
          <span className="mt-1 block text-[0.75rem] text-sidebar-foreground/60">you are on a course</span>
        </span>
      </Link>

      <nav aria-label="Main" className="flex flex-col gap-1 px-1 lg:px-3">
        {items.map((item) => (
          <NavLink key={item.href} href={item.href} label={item.label} icon={item.icon} active={item.href === current} />
        ))}
      </nav>

      <div className="mt-auto flex flex-col gap-1 px-1 pb-4 lg:px-3">
        {identity?.role === "admin" && (
          <NavLink href="/settings" label="Settings" icon="settings" active={isActive(pathname, "/settings")} />
        )}

        {identity && (
          <form action={logout} className="mt-2 border-t border-sidebar-border pt-3">
            <button
              type="submit"
              aria-label="Sign out"
              className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-full p-2 text-left transition-colors duration-150 hover:bg-sidebar-accent lg:pr-3"
            >
              <span className="flex min-w-0 items-center gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-gold text-[0.6875rem] font-bold text-[#0B1030]">
                  {identity.name ? identity.name.slice(0, 2).toUpperCase() : "AD"}
                </span>
                <span className="hidden min-w-0 lg:block">
                  <span className="block truncate text-[0.8125rem] font-semibold">{identity.name || "Admin"}</span>
                  <span className="block text-[0.75rem] text-sidebar-foreground/60">
                    {identity.role === "admin" ? "Senior admin" : identity.unit ? `Leads ${identity.unit.name}` : "Cell leader"}
                  </span>
                </span>
              </span>
              <Icon name="logout" className="hidden size-4 text-sidebar-foreground/60 lg:block" />
            </button>
          </form>
        )}
      </div>
    </aside>
  );
}

function NavLink({ href, label, icon, active }: { href: string; label: string; icon: Parameters<typeof Icon>[0]["name"]; active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      aria-label={label}
      className={cn(
        "relative flex min-h-11 items-center justify-center gap-3 rounded-full px-3 text-[0.875rem] font-medium transition-colors duration-500 lg:justify-start lg:px-4",
        active ? "text-nav-pill-foreground" : "text-sidebar-foreground/72 hover:bg-sidebar-accent hover:text-sidebar-foreground",
      )}
    >
      {active && <motion.span layoutId="nav-pill" transition={glideTo} className="absolute inset-0 rounded-full bg-nav-pill shadow-[var(--nav-pill-shadow)]" aria-hidden />}
      <Icon name={icon} className={cn("relative size-5", active ? "text-band" : "")} />
      <span className="relative hidden lg:block">{label}</span>
    </Link>
  );
}
