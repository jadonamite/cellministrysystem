import { notFound, redirect } from "next/navigation";
import { callerRoster } from "@/lib/callers";
import { listLeaders } from "@/lib/leaders";
import { currentTenantId } from "@/lib/tenant";
import { slugify } from "@/lib/slug";

export const dynamic = "force-dynamic";

// A leader's own sign-in link: opens the login with their name already chosen.
export default async function LeaderLink({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tenantId = await currentTenantId();
  const [callers, leaders] = await Promise.all([callerRoster(), tenantId ? listLeaders(tenantId) : []]);
  const matches = [
    ...leaders.filter((l) => slugify(l.name) === slug).map((l) => `leader:${l._id}`),
    ...callers.filter((c) => slugify(c.name) === slug).map((c) => c.id),
  ];
  if (matches.length !== 1) notFound();
  redirect(`/login?as=${encodeURIComponent(matches[0])}`);
}
