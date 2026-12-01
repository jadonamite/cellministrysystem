import { cookies } from "next/headers";
import { PageHeader } from "@/components/shell/page-header";
import { ThemeSettings } from "@/components/settings/theme-settings";
import { CallerManager } from "@/components/settings/caller-manager";
import { AdminCodeForm } from "@/components/settings/admin-code-form";
import { LevelsEditor } from "@/components/settings/levels-editor";
import { getLevels, getUnits } from "@/lib/groups";
import { currentTenantId } from "@/lib/tenant";
import { ordered } from "@/lib/levels";
import { callerRoster } from "@/lib/callers";
import { getGroups, ancestryMap } from "@/lib/groups";
import { DEFAULT_INVITE } from "@/lib/contact-links";
import { Icon } from "@/components/icons";
import { getSession } from "@/lib/auth";
import { logout } from "@/app/login/actions";
import { saveAdminName, saveInviteTemplate, clearAdminName } from "./actions";

export const metadata = { title: "Settings · Outreach Call Center" };

export default async function SettingsPage() {
  const store = await cookies();
  const adminName = store.get("admin_name")?.value ?? "Admin";
  const hasCustomAdmin = Boolean(store.get("admin_name")?.value);
  const inviteTemplate = store.get("invite_template")?.value ?? DEFAULT_INVITE;
  const session = await getSession();

  // Units a leader can be bound to — anything below the root, at any depth,
  // labelled with the branch it sits in. No longer restricted to one level.
  const groups = await getGroups();
  const ancestry = ancestryMap(groups);
  const seniorCells = groups
    .filter((g) => g.parentId !== null)
    .map((g) => {
      const chain = ancestry.get(g._id) ?? [];
      const team = chain[chain.length - 1];
      return { id: g._id, name: g.name, team: team?.name ?? "" };
    })
    .sort((a, b) => a.team.localeCompare(b.team) || a.name.localeCompare(b.name));

  const tenantId = await currentTenantId();
  const [levels, units] = tenantId ? await Promise.all([getLevels(tenantId), getUnits(tenantId)]) : [[], []];
  const levelRows = ordered(levels).map((l) => ({ ...l, used: units.filter((u) => u.levelId === l.id).length }));

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader title="Settings" subtitle="Structure, sign-in and messages" />

      <div className="card-soft bg-card space-y-4 rounded-3xl p-5 sm:p-6">
        <div>
          <h2 className="text-base font-bold">Admin</h2>
          <p className="text-muted-foreground mt-0.5 text-xs">
            Shown in the dashboard greeting and on events you run
          </p>
        </div>
        <form action={saveAdminName} className="flex flex-wrap gap-2.5">
          <input
            name="name"
            defaultValue={adminName}
            maxLength={40}
            placeholder="Admin name"
            className="border border-input bg-card placeholder:text-label-3 focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:border-ring h-11 flex-1 rounded-full px-4 text-sm font-medium outline-none"
          />
          <button
            type="submit"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-[0.875rem] font-medium text-primary-foreground transition-colors duration-150 hover:bg-band hover:text-white disabled:pointer-events-none disabled:opacity-45 cursor-pointer"
          >
            Save
          </button>
          {hasCustomAdmin && (
            <button
              type="submit"
              formAction={clearAdminName}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-border bg-card px-5 text-[0.875rem] font-medium text-foreground transition-colors duration-150 disabled:pointer-events-none disabled:opacity-45 cursor-pointer hover:border-destructive hover:text-destructive"
            >
              Delete
            </button>
          )}
        </form>
      </div>

      {session?.role === "admin" && levelRows.length > 0 && <LevelsEditor levels={levelRows} />}

      <AdminCodeForm />

      <div className="card-soft bg-card space-y-4 rounded-3xl p-5 sm:p-6">
        <div>
          <h2 className="text-base font-bold">Invite message</h2>
          <p className="text-muted-foreground mt-0.5 text-xs">
            Sent via WhatsApp from the call dialog and seeded into the SMS composer.
            Tokens fill in per person:{" "}
            <code className="bg-secondary rounded px-1 py-0.5">{"{name}"}</code>{" "}
            <code className="bg-secondary rounded px-1 py-0.5">{"{event}"}</code>
          </p>
        </div>
        <form action={saveInviteTemplate} className="space-y-3">
          <textarea
            name="template"
            defaultValue={inviteTemplate}
            rows={4}
            maxLength={500}
            className="border border-input bg-card placeholder:text-label-3 focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:border-ring w-full resize-y rounded-2xl p-4 text-sm outline-none"
          />
          <button
            type="submit"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-[0.875rem] font-medium text-primary-foreground transition-colors duration-150 hover:bg-band hover:text-white disabled:pointer-events-none disabled:opacity-45 cursor-pointer"
          >
            Save invite
          </button>
        </form>
      </div>

      <div className="card-soft bg-card space-y-4 rounded-3xl p-5 sm:p-6">
        <div>
          <h2 className="text-base font-bold">Appearance</h2>
          <p className="text-muted-foreground mt-0.5 text-xs">
            Both modes are hand-tuned — pick your poison
          </p>
        </div>
        <ThemeSettings />
      </div>

      <CallerManager callers={await callerRoster()} seniorCells={seniorCells} />

      {/*
        Data & sync — hidden from admins (internal plumbing detail, not
        actionable). Kept here for reference:
        - Groups source: e-register-nine.vercel.app/api/groups (refreshes every 5 min)
        - Active event + contacts/outreach data come from the outreach API.
      */}

      <div className="card-soft bg-card flex flex-wrap items-center justify-between gap-3 rounded-3xl p-5 sm:p-6">
        <div>
          <h2 className="text-base font-bold">
            Signed in{session?.role === "admin" ? " as Admin" : session?.role === "caller" ? ` as ${session.name}` : ""}
          </h2>
          <p className="text-muted-foreground mt-0.5 text-xs">
            End this session on this device
          </p>
        </div>
        <form action={logout}>
          <button
            type="submit"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-border bg-card px-5 text-[0.875rem] font-medium text-foreground transition-colors duration-150 disabled:pointer-events-none disabled:opacity-45 cursor-pointer hover:border-destructive hover:text-destructive"
          >
            <Icon name="logout" className="size-4" /> Sign out
          </button>
        </form>
      </div>
    </div>
  );
}
