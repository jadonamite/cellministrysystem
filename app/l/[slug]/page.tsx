import { notFound, redirect } from "next/navigation";
import { callerRoster } from "@/lib/callers";
import { slugify } from "@/lib/slug";

export const dynamic = "force-dynamic";

// A leader's own sign-in link: opens the login with their name already chosen.
export default async function LeaderLink({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const roster = await callerRoster();
  const matches = roster.filter((c) => slugify(c.name) === slug);
  if (matches.length !== 1) notFound();
  redirect(`/login?as=${encodeURIComponent(matches[0].id)}`);
}
