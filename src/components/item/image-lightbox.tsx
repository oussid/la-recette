"use client";

import { useRef, useState } from "react";
import { CloudImage } from "@/components/cloud-image";
import { ActionPill } from "@/components/header-bar";
import { CloseIcon, ExpandIcon } from "@/components/icons";
import { IconButton } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";

/** Expand button over the hero, opening the photo full screen (Esc or a tap outside closes it). */
export function ImageLightbox({ publicId, alt }: { publicId: string; alt: string }) {
  const { t } = useI18n();
  const dialogRef = useRef<HTMLDialogElement>(null);
  // The full-size image is only mounted while open: no download until asked for.
  const [open, setOpen] = useState(false);
  const close = () => dialogRef.current?.close();

  return (
    <>
      <div className="absolute bottom-3 end-3">
        <ActionPill>
          <IconButton
            label={t("item.expandPhoto")}
            onClick={() => {
              setOpen(true);
              dialogRef.current?.showModal();
            }}
          >
            <ExpandIcon className="size-4.5" />
          </IconButton>
        </ActionPill>
      </div>

      <dialog
        ref={dialogRef}
        aria-label={alt}
        onClose={() => setOpen(false)}
        className="fixed inset-0 m-0 size-full max-h-none max-w-none bg-black p-0 backdrop:bg-black"
      >
        <div onClick={(e) => e.target === e.currentTarget && close()} className="grid size-full place-items-center p-4">
          {open && <CloudImage publicId={publicId} alt={alt} width={1600} height={1200} sizes="100vw" className="max-h-full w-auto object-contain!" />}
        </div>
        <div className="absolute end-3 top-3">
          <IconButton label={t("item.closePhoto")} onClick={close} className="bg-white/15 text-white hover:bg-white/25">
            <CloseIcon />
          </IconButton>
        </div>
      </dialog>
    </>
  );
}
