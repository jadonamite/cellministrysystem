"use client";

import { useState, useTransition } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { PillButton } from "@/components/ui/kit/PillButton";
import { SelectMenu } from "@/components/ui/kit/SelectMenu";
import { useStatus } from "@/components/status/status-popup";
import { addUnitAction } from "@/app/(app)/teams/actions";
import type { UnitKind } from "@/lib/types";
import { Field, FormError, Segmented, inputCls } from "./fields";

export interface LevelOption {
  id: string;
  name: string;
  rank: number;
}

/**
 * Register a unit under another. The choice is Cell or Department: a cell takes any level below its
 * parent; a department hangs off the parent beside its cells.
 */
export function AddUnitDialog({
  open,
  onOpenChange,
  parent,
  levels,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  parent: { id: string; name: string; levelRank: number };
  levels: LevelOption[];
}) {
  const below = levels.filter((l) => l.rank > parent.levelRank);
  const [kind, setKind] = useState<UnitKind>("cell");
  const [levelId, setLevelId] = useState(below[0]?.id ?? "");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();
  const status = useStatus();
  const level = below.find((l) => l.id === levelId);
  const what = kind === "department" ? "department" : (level?.name ?? "unit");

  function submit() {
    setError(null);
    if (name.trim().length < 2) return setError("Give it a name.");
    if (kind === "cell" && !level) return setError("Pick its level.");
    onOpenChange(false);
    start(async () => {
      const r = await status.run(
        { working: `Registering ${name.trim()}`, done: `${name.trim()} is registered`, line: () => `It sits under ${parent.name}. Add its leader from its page.` },
        () => addUnitAction({ parentId: parent.id, name: name.trim(), levelId, kind }),
        { label: "Back to the form", onClick: () => onOpenChange(true) }
      );
      if (r?.ok) setName("");
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[26rem] gap-5">
        <div className="space-y-1">
          <DialogTitle className="text-[1.1875rem]">Add under {parent.name}</DialogTitle>
          <DialogDescription className="text-[0.875rem] text-label-2">
            New units start empty. Add the leader and people once it exists.
          </DialogDescription>
        </div>
        <Segmented<UnitKind>
          label="What are you adding"
          value={kind}
          onChange={setKind}
          options={[
            { value: "cell", label: "Cell", hint: "Part of the cell structure" },
            { value: "department", label: "Department", hint: "Choir, ushering, media..." },
          ]}
        />
        {kind === "cell" && below.length > 1 && (
          <Field label="Level">
            <SelectMenu
              label="Level"
              value={levelId}
              onChange={setLevelId}
              options={below.map((l) => ({ value: l.id, label: l.name }))}
            />
          </Field>
        )}
        <Field label={`Name of the ${what.toLowerCase()}`}>
          <input
            className={inputCls}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            maxLength={60}
            autoFocus
            placeholder={kind === "department" ? "Choir" : "Grace"}
          />
        </Field>
        <FormError text={error} />
        <PillButton className="w-full" onClick={submit}>
          Add {what.toLowerCase()}
        </PillButton>
      </DialogContent>
    </Dialog>
  );
}
