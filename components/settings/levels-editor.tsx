"use client";

import { useState, useTransition } from "react";
import { Icon } from "@/components/icons";
import { PillButton } from "@/components/ui/kit/PillButton";
import { useStatus } from "@/components/status/status-popup";
import { inputCls } from "@/components/structure/fields";
import { addLevelAction, removeLevelAction, renameLevelAction, setLevelOptionalAction } from "@/app/(app)/settings/actions";

type Level = { id: string; name: string; rank: number; optional: boolean; used: number };

/**
 * The client's own chain of levels, top to bottom. Rename any level, mark it optional (units may skip
 * it), insert a new one below any level, or remove one that nothing uses.
 */
export function LevelsEditor({ levels }: { levels: Level[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [inserting, setInserting] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [, start] = useTransition();
  const status = useStatus();
  const bottom = levels.at(-1)?.id;

  const run = (working: string, done: string, work: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      await status.run({ working, done }, work);
    });

  return (
    <section id="levels" className="card-soft bg-card space-y-4 rounded-3xl p-6 sm:p-6" aria-labelledby="levels-h">
      <div>
        <h2 id="levels-h" className="text-base font-bold">Levels</h2>
        <p className="mt-1 text-[0.8125rem] text-label-2">
          The chain from the top of your structure down to the cell. Optional levels can be skipped: a cell can sit
          straight under a PCF.
        </p>
      </div>
      <ol className="divide-y divide-border">
        {levels.map((l) => (
          <li key={l.id} className="grid gap-2 py-2">
            {/* name and count on one line; the controls in a fixed column so every row lines up */}
            <div className="grid gap-1 sm:flex sm:items-center sm:gap-2">
              <span className="flex min-w-0 items-center gap-2">
              {editing === l.id ? (
                <input
                  className={`${inputCls} max-w-[16rem]`}
                  value={draft}
                  autoFocus
                  aria-label={`New name for ${l.name}`}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") { setEditing(null); run("Renaming", `Renamed to ${draft.trim()}`, () => renameLevelAction(l.id, draft)); }
                    if (e.key === "Escape") setEditing(null);
                  }}
                  onBlur={() => setEditing(null)}
                />
              ) : (
                <button type="button" onClick={() => { setEditing(l.id); setDraft(l.name); }} className="inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-[0.9375rem] font-semibold hover:bg-muted" aria-label={`Rename ${l.name}`}>
                  {l.name} <Icon name="edit" className="size-3.5 text-label-3" />
                </button>
              )}
              <span className="text-[0.75rem] text-label-2">{l.used ? `${l.used} unit${l.used === 1 ? "" : "s"}` : "unused"}</span>
              </span>
              <span className="flex items-center gap-1 sm:ml-auto">
                {l.id !== bottom ? (
                  <label className="inline-flex min-h-11 w-[6.5rem] cursor-pointer items-center gap-2 px-2 text-[0.8125rem] text-label-2">
                    <input
                      type="checkbox"
                      className="size-4 accent-[var(--primary)]"
                      checked={l.optional}
                      onChange={(e) => run("Saving", e.target.checked ? `${l.name} can be skipped` : `${l.name} is required`, () => setLevelOptionalAction(l.id, e.target.checked))}
                    />
                    Optional
                  </label>
                ) : (
                  <span className="w-[6.5rem]" aria-hidden />
                )}
                <button type="button" onClick={() => { setInserting(l.id); setNewName(""); }} className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-[0.8125rem] text-label-2 hover:bg-muted hover:text-foreground">
                  <Icon name="add" className="size-4" /> Below
                </button>
                {l.id !== bottom && l.used === 0 && (
                  <button type="button" onClick={() => run(`Removing ${l.name}`, `${l.name} is removed`, () => removeLevelAction(l.id))} className="inline-flex min-h-11 items-center rounded-full px-3 text-[0.8125rem] text-label-2 hover:text-destructive">
                    Remove
                  </button>
                )}
              </span>
            </div>
            {inserting === l.id && (
              <div className="flex flex-wrap gap-2 pl-2">
                <input className={`${inputCls} max-w-[16rem]`} value={newName} autoFocus placeholder={`Level below ${l.name}`} aria-label={`Name of the level below ${l.name}`} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setInserting(null)} />
                <PillButton chip={false} onClick={() => { setInserting(null); run("Adding the level", `${newName.trim()} added below ${l.name}`, () => addLevelAction(newName, l.id)); }}>
                  Add level
                </PillButton>
                <button type="button" onClick={() => setInserting(null)} className="inline-flex min-h-11 items-center px-3 text-[0.8125rem] text-label-2">Cancel</button>
              </div>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
