import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import badge from "@/public/images/blw-badge.png";
import { Sidebar } from "@/components/shell/sidebar";
import { SidebarProgress, SidebarProgressSkeleton } from "@/components/shell/sidebar-progress";
import { BottomNav } from "@/components/shell/bottom-nav";
import { getSession } from "@/lib/auth";
import { logout } from "@/app/login/actions";
import { Icon } from "@/components/icons";
import { homeFor } from "@/components/shell/nav-items";
import { cn } from "@/lib/utils";
import { StatusProvider } from "@/components/status/status-popup";

// The midnight frame holds the sidebar and one rounded paper panel with the page in it.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  const unit = session?.role === "leader" ? { id: session.unitId, name: session.unitName ?? "My unit" } : null;
  const identity = session
    ? { role: session.role, name: session.role === "caller" || session.role === "leader" ? session.name : undefined, unit }
    : null;

  return (
    <div className="app-frame flex min-h-svh flex-1 flex-col bg-frame">
      {session && (
        <>
          <Sidebar
            identity={identity}
            progress={
              session.role === "leader" ? null : (
                <Suspense fallback={<SidebarProgressSkeleton />}>
                  <SidebarProgress />
                </Suspense>
              )
            }
          />
          <BottomNav role={session.role} unit={unit} />
          <div className="flex min-h-14 items-center justify-between gap-3 px-4 pt-[env(safe-area-inset-top)] text-sidebar-foreground md:hidden">
            <Link href={homeFor(session.role, unit)} className="flex min-h-11 items-center gap-3">
              <Image src={badge} alt="" width={32} height={32} className="size-8 rounded-full" />
              <span className="display text-[0.875rem] tracking-[0.02em]">Cell Ministry</span>
            </Link>
            <div className="flex items-center gap-1">
              {session.role === "admin" && (
                <Link href="/settings" aria-label="Settings" className="grid size-11 place-items-center rounded-full text-sidebar-foreground/72 hover:text-sidebar-foreground">
                  <Icon name="settings" className="size-5" />
                </Link>
              )}
              <form action={logout}>
                <button type="submit" aria-label="Sign out" className="grid size-11 cursor-pointer place-items-center rounded-full text-sidebar-foreground/72 hover:text-sidebar-foreground">
                  <Icon name="logout" className="size-5" />
                </button>
              </form>
            </div>
          </div>
        </>
      )}
      <div className={cn("flex flex-1 flex-col", session && "pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0 md:pl-16 lg:pl-60")}>
        <div className="relative flex-1 rounded-t-[28px] bg-background text-foreground md:m-3 md:rounded-[28px]">
          <StatusProvider>{children}</StatusProvider>
        </div>
      </div>
    </div>
  );
}
