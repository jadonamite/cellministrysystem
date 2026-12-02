"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ImageSquareIcon, CheckCircleIcon } from "@phosphor-icons/react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { PillButton } from "@/components/ui/kit/PillButton";
import { useStatus } from "@/components/status/status-popup";
import { setUnitPhotoAction } from "@/app/(app)/teams/actions";
import { cn } from "@/lib/utils";

type Photo = { src: string; alt: string; event: string };

/** A unit's cover photo, picked from the zone's gallery. Managers can change or remove it. */
export function UnitCover({ unitId, name, photo, photos, canEdit }: { unitId: string; name: string; photo: string | null; photos: Photo[]; canEdit: boolean }) {
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<string | null>(photo);
  const status = useStatus();
  const router = useRouter();

  if (!photo && !canEdit) return null;

  const save = async (src: string | null) => {
    const r = await status.run({ working: src ? "Setting the photo" : "Removing the photo", done: src ? "Photo set" : "Photo removed" }, () => setUnitPhotoAction(unitId, src));
    if (r?.ok) {
      setOpen(false);
      router.refresh();
    }
  };

  return (
    <>
      {photo ? (
        <figure className="relative overflow-hidden rounded-[28px] bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt={`${name}`} className="aspect-[21/9] w-full object-cover object-[50%_30%]" />
          {canEdit && (
            <div className="absolute right-3 bottom-3">
              <PillButton variant="glass" chip={false} onClick={() => { setPick(photo); setOpen(true); }}>Change photo</PillButton>
            </div>
          )}
        </figure>
      ) : (
        <button
          type="button"
          onClick={() => { setPick(null); setOpen(true); }}
          className="flex aspect-[21/9] w-full flex-col items-center justify-center gap-2 rounded-[28px] border border-dashed border-border text-label-2 transition-colors hover:border-label-3 hover:text-foreground"
        >
          <ImageSquareIcon weight="fill" size={28} />
          <span className="text-[0.9375rem] font-medium">Add a photo for {name}</span>
        </button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[48rem] gap-6">
          <div className="grid gap-1 pr-6">
            <DialogTitle>Photo for {name}</DialogTitle>
            <DialogDescription>From the zone&apos;s gallery. New uploads to the gallery folders show up here.</DialogDescription>
          </div>
          {photos.length === 0 ? (
            <p className="text-[0.875rem] text-label-2">The gallery has no photos yet.</p>
          ) : (
            <ul className="grid max-h-[50svh] grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-3" data-lenis-prevent>
              {photos.map((p) => (
                <li key={p.src}>
                  <button
                    type="button"
                    onClick={() => setPick(p.src)}
                    aria-pressed={pick === p.src}
                    aria-label={`${p.alt}${p.event ? `, ${p.event}` : ""}`}
                    className={cn("relative block w-full overflow-hidden rounded-2xl ring-offset-2 ring-offset-background transition-shadow", pick === p.src && "ring-2 ring-foreground")}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.src} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
                    {pick === p.src && <CheckCircleIcon weight="fill" size={24} className="absolute top-2 right-2 text-white drop-shadow" />}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            {photo && <PillButton variant="ghost" chip={false} onClick={() => save(null)}>Remove photo</PillButton>}
            <PillButton disabled={!pick || pick === photo} onClick={() => pick && save(pick)}>Use this photo</PillButton>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
