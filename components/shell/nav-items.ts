import type { IconName } from "@/components/icons";

export type NavItem = { href: string; label: string; short: string; icon: IconName };

const ADMIN_NAV: NavItem[] = [
  { href: "/dashboard", label: "Overview", short: "Overview", icon: "dashboard" },
  { href: "/contacts", label: "Flock Roster", short: "Roster", icon: "contacts" },
  { href: "/teams", label: "Hierarchy Tree", short: "Tree", icon: "teams" },
  { href: "/follow-ups", label: "Follow-ups", short: "Follow-ups", icon: "followups" },
  { href: "/events", label: "Campaigns", short: "Events", icon: "events" },
];

// Cell leaders sign in as callers and work inside the roster, so their pages all live under /contacts.
const LEADER_NAV: NavItem[] = [
  { href: "/contacts", label: "Flock Roster", short: "Roster", icon: "contacts" },
  { href: "/contacts/calls", label: "Calls to make", short: "Calls", icon: "cards" },
  { href: "/contacts/new", label: "Add soul", short: "Add soul", icon: "user-plus" },
];

export function navFor(role: string | undefined): NavItem[] {
  return role === "caller" ? LEADER_NAV : ADMIN_NAV;
}

export function homeFor(role: string | undefined): string {
  return role === "caller" ? "/contacts" : "/dashboard";
}

// The current item is the longest href the path sits under, so /contacts/calls doesn't also light /contacts.
export function activeHref(pathname: string, items: { href: string }[]): string | undefined {
  return items
    .filter((i) => pathname === i.href || pathname.startsWith(i.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

export function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}
