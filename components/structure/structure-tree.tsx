"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import type { StructureRow } from "@/lib/structure";
import { cn } from "@/lib/utils";
import { AddUnitDialog, type LevelOption } from "./add-unit-dialog";

/**
 * The whole branch as an indented list. Units with children fold open and shut; each row links to the
 * unit's page, and units that can hold more get an "Add under" button.
 */
export function StructureTree({ rows, levels }: { rows: StructureRow[]; levels: LevelOption[] }) {
  // open the top two depths by default; deeper branches start folded
  const [open, setOpen] = useState<Set<string>>(() => new Set(rows.filter((r) => r.depth < 2).map((r) => r.id)));
  const [adding, setAdding] = useState<StructureRow | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const visible = useMemo(() => {
    const byId = new Map(rows.map((r) => [r.id, r]));
    return rows.filter((r) => {
      let p = r.parentId ? byId.get(r.parentId) : undefined;
      while (p) {
        if (!open.has(p.id)) return false;
        p = p.parentId ? byId.get(p.parentId) : undefined;
      }
      return true;
    });
  }, [rows, open]);

  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <>
      <ul className="divide-y divide-border overflow-hidden rounded-3xl bg-card" role="tree" aria-label="Structure">
        {visible.map((r) => (
          <li
            key={r.id}
            role="treeitem"
            aria-level={r.depth + 1}
            aria-expanded={r.childCount ? open.has(r.id) : undefined}
            aria-selected={false}
            className="flex items-center gap-2 py-1.5 pr-3"
            style={{ paddingLeft: `calc(${Math.min(r.depth, 6)} * 1.25rem + 0.5rem)` }}
          >
            {r.childCount ? (
              <button
                type="button"
                onClick={() => toggle(r.id)}
                aria-label={`${open.has(r.id) ? "Fold" : "Open"} ${r.name}`}
                className="grid size-11 shrink-0 place-items-center rounded-full text-label-2 hover:bg-muted"
              >
                <Icon name={open.has(r.id) ? "chevron-down" : "chevron-right"} className="size-4" />
              </button>
            ) : (
              <span className="size-11 shrink-0" aria-hidden />
            )}
            <Link href={`/teams/${r.id}`} className="grid min-h-11 min-w-0 flex-1 content-center rounded-xl px-1 hover:underline underline-offset-4">
              <span className="flex min-w-0 items-center gap-2">
                <span className="truncate text-[0.9375rem] font-semibold">{r.name}</span>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold",
                    r.kind === "department" ? "bg-gold/20 text-foreground" : "bg-muted text-label-2"
                  )}
                >
                  {r.level}
                </span>
              </span>
              <span className="truncate text-[0.75rem] text-label-2">
                {r.leader ? `Led by ${r.leader}` : "No leader yet"}
                {r.childCount > 0 && ` · ${r.childCount} under it`}
              </span>
            </Link>
            {r.canAdd && (
              <button
                type="button"
                onClick={() => { setAdding(r); setAddOpen(true); }}
                className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-[0.8125rem] font-medium text-label-2 hover:bg-muted hover:text-foreground"
              >
                <Icon name="add" className="size-4" />
                <span className="hidden sm:inline">Add under</span>
                <span className="sr-only sm:hidden">Add under {r.name}</span>
              </button>
            )}
          </li>
        ))}
      </ul>
      {adding && (
        <AddUnitDialog
          key={adding.id}
          open={addOpen}
          onOpenChange={setAddOpen}
          parent={{ id: adding.id, name: adding.name, levelRank: adding.levelRank }}
          levels={levels}
        />
      )}
    </>
  );
}
