"use client";

import { useId, useState, type DragEvent } from "react";
import { CloudImage } from "@/components/cloud-image";
import { ImageIcon, TrashIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { useI18n } from "@/i18n/client";
import type { ImageInput } from "@/lib/validators/common";
import { cn } from "@/lib/utils";
import { getUploadSignatureAction } from "@/server/actions/admin";

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

/** Sends `file` straight to Cloudinary with a server-signed request; the server verifies the result on save. */
async function uploadToCloudinary(file: File, folder: "categories" | "products" | "deals"): Promise<NonNullable<ImageInput>> {
  const sig = await getUploadSignatureAction({ folder });
  if (!sig.ok) throw new Error(sig.error);
  const { uploadUrl, apiKey, signature, ...params } = sig.data;
  const body = new FormData();
  body.append("file", file);
  body.append("api_key", apiKey);
  body.append("signature", signature);
  Object.entries(params).forEach(([k, v]) => body.append(k, String(v)));
  const res = await fetch(uploadUrl, { method: "POST", body }).then((r) => r.json());
  if (res.error) throw new Error(res.error.message);
  return { publicId: res.public_id, version: res.version, signature: res.signature, width: res.width, height: res.height };
}

/**
 * Photo of a record: a 4:3 tile showing the current image, or a drop zone to add one
 * (click, or drop a file on it). The new image only replaces the old one on save.
 */
export function ImageUpload({
  folder,
  currentPublicId,
  onChange,
}: {
  folder: "categories" | "products" | "deals";
  currentPublicId: string | null;
  onChange: (image: ImageInput) => void;
}) {
  const id = useId();
  const { t } = useI18n();
  const [preview, setPreview] = useState(currentPublicId);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File | undefined) {
    if (!file || busy) return;
    setError(null);
    if (!file.type.startsWith("image/")) return setError(t("admin.image.notImage"));
    if (file.size > MAX_UPLOAD_BYTES) return setError(t("admin.image.tooBig"));
    setBusy(true);
    try {
      const image = await uploadToCloudinary(file, folder);
      setPreview(image.publicId);
      onChange(image);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : t("admin.image.failed"));
    } finally {
      setBusy(false);
    }
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    upload(e.dataTransfer.files[0]);
  };

  return (
    <div className="space-y-3">
      {/* The real file input stays focusable but hidden; the tile and buttons are its labels. */}
      <input
        id={id}
        type="file"
        accept="image/*"
        disabled={busy}
        onChange={(e) => {
          upload(e.target.files?.[0]);
          e.target.value = ""; // picking the same file again still uploads
        }}
        className="peer sr-only"
      />
      <label
        htmlFor={id}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          "relative block aspect-4/3 cursor-pointer overflow-hidden rounded-xl bg-muted transition peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring peer-disabled:cursor-wait",
          !preview && "border-2 border-dashed border-border hover:border-muted-foreground/40",
          dragging && "border-2 border-dashed border-foreground bg-brand-soft",
        )}
      >
        {preview ? (
          <CloudImage publicId={preview} alt="" width={480} height={360} sizes="(min-width: 1024px) 320px, 100vw" className="size-full" />
        ) : (
          <span className="flex size-full flex-col items-center justify-center gap-2 p-4 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-background shadow-sm">
              <ImageIcon />
            </span>
            <span className="text-sm font-semibold">{t("admin.image.add")}</span>
            <span className="text-xs text-muted-foreground">{t("admin.image.hint")}</span>
          </span>
        )}
        {busy && (
          <span className="absolute inset-0 grid place-items-center bg-background/70 backdrop-blur-sm">
            <span className="flex items-center gap-2 text-sm font-semibold">
              <Spinner />
              {t("admin.image.uploading")}
            </span>
          </span>
        )}
      </label>
      {preview && (
        <div className="flex gap-2">
          <Button asChild variant="secondary" size="sm" className="flex-1 cursor-pointer">
            <label htmlFor={id} aria-disabled={busy || undefined}>
              <ImageIcon className="size-4" />
              {t("admin.image.replace")}
            </label>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={busy}
            className="text-muted-foreground hover:text-destructive"
            onClick={() => {
              setPreview(null);
              onChange(null);
            }}
          >
            <TrashIcon className="size-4" />
            {t("admin.image.remove")}
          </Button>
        </div>
      )}
      <FieldError>{error}</FieldError>
    </div>
  );
}
