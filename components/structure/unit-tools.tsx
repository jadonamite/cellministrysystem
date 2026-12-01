"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { PillButton } from "@/components/ui/kit/PillButton";
import { SelectMenu } from "@/components/ui/kit/SelectMenu";
import { Icon } from "@/components/icons";
import { useStatus } from "@/components/status/status-popup";
import { archiveUnitAction, promoteUnitAction, renameUnitAction } from "@/app/(app)/teams/actions";
import { AddUnitDialog, type LevelOption } from "./add-unit-dialog";
import { Field, FormError, inputCls } from "./fields";

type Unit = { id: string; name: string; level: string; levelRank: number; kind: "cell" | "department"; parentId: string | null };

const tool =
  "inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-[0.875rem] font-medium hover:border-label-3";

/**
 * The actions on a unit's page. Which ones show is decided on the server: `canAdd` when the unit has
 * levels below it, `canEdit` when the signed-in person sits above this unit.
 */
export function UnitTools({
  unit,
  levels,
  canAdd,
  canEdit,
  promoteTo,
}: {
  unit: Unit;
  levels: LevelOption[];
  canAdd: boolean;
  canEdit: boolean;
  /** levels this person may promote the unit to, nearest first */
  promoteTo: LevelOption[];
}) {
  const [dialog, setDialog] = useState<"add" | "rename" | "promote" | "remove" | null>(null);
  const [name, setName] = useState(unit.name);
  const [target, setTarget] = useState(promoteTo[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();
  const status = useStatus();
  const router = useRouter();
  const close = (o: boolean) => !o && setDialog(null);

  function rename() {
    if (name.trim().length < 2) return setError("Give it a name.");
    setDialog(null);
    start(async () => {
      await status.run({ working: "Renaming", done: `Renamed to ${name.trim()}` }, () => renameUnitAction(unit.id, name.trim()), {
        label: "Back to the form",
        onClick: () => setDialog("rename"),
      });
    });
  }

  function promote() {
    const to = promoteTo.find((l) => l.id === target);
    if (!to) return setError("Pick the level.");
    setDialog(null);
    start(async () => {
      await status.run(
        { working: `Promoting ${unit.name}`, done: `${unit.name} is now a ${to.name}`, line: () => "It can now hold units at the levels below it. The promotion is kept in its history." },
        () => promoteUnitAction(unit.id, to.id)
      );
    });
  }

  function remove() {
    setDialog(null);
    start(async () => {
      const r = await status.run(
        { working: `Removing ${unit.name}`, done: `${unit.name} is removed`, line: () => "Its history stays on record." },
        () => archiveUnitAction(unit.id)
      );
      if (r?.ok) router.push(unit.parentId ? `/teams/${unit.parentId}` : "/teams");
    });
  }

  if (!canAdd && !canEdit) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {canAdd && (
        <PillButton onClick={() => setDialog("add")} mark={<Icon name="add" className="size-4" />}>
          Add under {unit.name}
        </PillButton>
      )}
      {canEdit && (
        <>
          <button type="button" className={tool} onClick={() => { setError(null); setDialog("rename"); }}>
            <Icon name="edit" className="size-4" /> Rename
          </button>
          {unit.kind === "cell" && promoteTo.length > 0 && (
            <button type="button" className={tool} onClick={() => { setError(null); setDialog("promote"); }}>
              <Icon name="chevron-up" className="size-4" /> Promote
            </button>
          )}
          <button type="button" className={`${tool} hover:border-destructive hover:text-destructive`} onClick={() => setDialog("remove")}>
            Remove
          </button>
        </>
      )}

      {canAdd && (
        <AddUnitDialog open={dialog === "add"} onOpenChange={(o) => setDialog(o ? "add" : null)} parent={unit} levels={levels} />
      )}

      <Dialog open={dialog === "rename"} onOpenChange={close}>
        <DialogContent className="max-w-[24rem] gap-5">
          <DialogTitle className="text-[1.1875rem]">Rename {unit.name}</DialogTitle>
          <DialogDescription className="sr-only">Choose a new name</DialogDescription>
          <Field label="New name">
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && rename()} maxLength={60} autoFocus />
          </Field>
          <FormError text={error} />
          <PillButton className="w-full" onClick={rename}>Save name</PillButton>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "promote"} onOpenChange={close}>
        <DialogContent className="max-w-[24rem] gap-5">
          <div className="space-y-1">
            <DialogTitle className="text-[1.1875rem]">Promote {unit.name}</DialogTitle>
            <DialogDescription className="text-[0.875rem] text-label-2">
              A promoted unit can start units below it. {unit.name} keeps its people and its leader.
            </DialogDescription>
          </div>
          {promoteTo.length > 1 ? (
            <Field label="Promote to">
              <SelectMenu label="Promote to" value={target} onChange={setTarget} options={promoteTo.map((l) => ({ value: l.id, label: l.name }))} />
            </Field>
          ) : (
            <p className="text-[0.9375rem]">
              {unit.level} to <strong>{promoteTo[0]?.name}</strong>
            </p>
          )}
          <FormError text={error} />
          <PillButton className="w-full" onClick={promote}>Promote</PillButton>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "remove"} onOpenChange={close}>
        <DialogContent className="max-w-[24rem] gap-5">
          <div className="space-y-1">
            <DialogTitle className="text-[1.1875rem]">Remove {unit.name}?</DialogTitle>
            <DialogDescription className="text-[0.875rem] text-label-2">
              It disappears from the structure. Its history stays on record. Units under it have to be moved or removed first.
            </DialogDescription>
          </div>
          <div className="grid gap-2">
            <button type="button" onClick={remove} className="inline-flex min-h-11 items-center justify-center rounded-full bg-destructive px-5 text-[0.9375rem] font-medium text-white">
              Remove {unit.name}
            </button>
            <PillButton className="w-full" variant="ghost" chip={false} onClick={() => setDialog(null)}>Keep it</PillButton>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
