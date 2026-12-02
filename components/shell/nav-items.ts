import type { IconName } from "@/components/icons";

export type NavItem = { href: string; label: string; short: string; icon: IconName };

const ADMIN_NAV: NavItem[] = [
  { href: "/dashboard", label: "Overview", short: "Overview", icon: "dashboard" },
  { href: "/people", label: "People", short: "People", icon: "user" },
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

export type NavUnit = { id: string; name: string } | null | undefined;

// A unit leader manages their own branch: their unit's page first, then the structure under it.
function unitNav(unit: { id: string; name: string }): NavItem[] {
  return [
    { href: "/dashboard", label: "Overview", short: "Overview", icon: "dashboard" },
    { href: `/teams/${unit.id}`, label: unit.name, short: unit.name.length > 10 ? "My unit" : unit.name, icon: "user-circle" },
    { href: "/people", label: "People", short: "People", icon: "user" },
    { href: "/teams", label: "Hierarchy Tree", short: "Tree", icon: "teams" },
  ];
}

export function navFor(role: string | undefined, unit?: NavUnit): NavItem[] {
  if (role === "leader" && unit) return unitNav(unit);
  return role === "caller" ? LEADER_NAV : ADMIN_NAV;
}

// The phone dock holds five at most: Follow-ups folds into Roster, which links to it at the top.
export function dockFor(role: string | undefined, unit?: NavUnit): NavItem[] {
  const items = navFor(role, unit);
  return items.length > 5 ? items.filter((i) => i.href !== "/follow-ups") : items;
}

export function homeFor(role: string | undefined, unit?: NavUnit): string {
  if (role === "leader" && unit) return "/dashboard";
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
