import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import badge from "@/public/images/blw-badge.png";
import photo from "@/public/images/zoneg/live/worship-eyes-closed.jpg";
import { LoginForm } from "./login-form";
import { getSession } from "@/lib/auth";
import { callerRoster } from "@/lib/callers";
import { listLeaders } from "@/lib/leaders";
import { currentTenantId } from "@/lib/tenant";

export const metadata = { title: "Sign in · Cell Ministry" };

// A paper card on the midnight frame: the form on the left, a service photo on the right.
// On phones the photo runs across the top and the form rises over it as a sheet.
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ as?: string }> }) {
  const { as } = await searchParams;
  const session = await getSession();
  if (session?.role === "admin") redirect("/dashboard");
  if (session?.role === "caller") redirect("/contacts");
  if (session?.role === "leader") redirect("/dashboard");

  const tenantId = await currentTenantId();
  const [callers, leaders] = await Promise.all([callerRoster(), tenantId ? listLeaders(tenantId) : []]);
  // Leaders bound to a unit sign in here; callers from the outreach roster keep working beside them.
  const roster = [
    ...leaders.map((l) => ({ id: `leader:${l._id}`, name: l.name, credential: l.credential })),
    ...callers.map(({ id, name }) => ({ id, name, credential: "pin" as const })),
  ];

  return (
    <div className="app-frame flex min-h-svh flex-1 flex-col bg-frame md:items-center md:p-4">
      <div className="flex w-full max-w-[1360px] flex-1 flex-col bg-background md:grid md:min-h-[min(880px,calc(100svh-6rem))] md:grid-cols-2 md:gap-4 md:rounded-[28px] md:p-4">
        <figure className="relative order-first m-0 h-[34svh] shrink-0 overflow-hidden md:order-last md:h-auto md:min-h-[640px] md:rounded-xl">
          <Image src={photo} alt="" fill priority placeholder="blur" sizes="(min-width: 768px) 50vw, 100vw" className="object-cover object-[50%_30%]" />
          <div className="absolute inset-0 bg-gradient-to-b from-[rgb(4_6_26/0.4)] to-transparent to-40% md:hidden" />
        </figure>

        <div className="relative z-10 -mt-8 flex flex-1 flex-col rounded-t-[28px] bg-background px-6 pt-3 pb-8 md:mt-0 md:rounded-none md:px-6 md:pt-2">
          <div aria-hidden className="mx-auto mb-2 h-1 w-10 rounded-full bg-border md:hidden" />
          <Link href="/" className="absolute top-[-26svh] left-4 flex min-h-11 items-center gap-3 text-sidebar-foreground md:static md:text-foreground" aria-label="BLWZONEG home">
            <Image src={badge} alt="" width={32} height={32} className="size-8 rounded-full" />
            <span className="display text-[0.875rem] tracking-[0.02em]">Cell Ministry</span>
          </Link>

          <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center gap-8 py-6 md:py-12">
            <div className="grid gap-2 text-center">
              <h1 className="display text-[2.125rem]">Sign in</h1>
              <p className="text-[0.875rem] leading-normal text-label-2">You are on a course.</p>
            </div>
            <LoginForm roster={roster} preselect={as} />
          </main>
        </div>
      </div>
      <Link href="/" className="hidden min-h-11 items-center px-3 pt-3 text-[0.8125rem] text-sidebar-foreground/70 hover:text-sidebar-foreground md:flex">
        Back to BLWZONEG
      </Link>
    </div>
  );
}
