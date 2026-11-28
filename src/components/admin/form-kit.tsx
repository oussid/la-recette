"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { CloudImage } from "@/components/cloud-image";
import { Button, ErrorText, Field } from "@/components/ui";
import { centimesToInput, parseMAD } from "@/lib/money";
import { useAction } from "@/lib/use-action";
import type { ImageInput } from "@/lib/validators/common";
import { getUploadSignatureAction } from "@/server/actions/admin";

type Result = { ok: true; data: unknown } | { ok: false; error: string; issues?: { path: string; message: string }[] };

/** Object state with a typed per-field setter. */
export function useFormState<T extends object>(initial: T) {
  const [value, setValue] = useState(initial);
  const set = <K extends keyof T>(key: K, v: T[K]) => setValue((s) => ({ ...s, [key]: v }));
  return [value, set, setValue] as const;
}

/** Save / delete shell shared by every admin entity form. */
export function EntityForm<D>({
  id,
  data,
  save,
  remove,
  listHref,
  children,
}: {
  id?: string;
  data: D;
  save: (input: { id?: string; data: D }) => Promise<Result>;
  remove?: (input: { id: string }) => Promise<Result>;
  listHref: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const { run, pending, error } = useAction();
  const done = () => {
    router.push(listHref);
    router.refresh();
  };
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        run(save, { id, data }, done);
      }}
    >
      {children}
      <ErrorText>{error}</ErrorText>
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>Enregistrer</Button>
        <Link href={listHref} className="px-4 py-2 text-sm">Annuler</Link>
        {id && remove && (
          <Button
            variant="danger"
            className="ml-auto"
            disabled={pending}
            onClick={() => window.confirm("Supprimer définitivement ?") && run(remove, { id }, done)}
          >
            Supprimer
          </Button>
        )}
      </div>
    </form>
  );
}

export function TextInput({ label, value, onChange, ...rest }: { label: string; value: string | null | undefined; onChange: (v: string) => void; required?: boolean; placeholder?: string; hint?: string }) {
  return (
    <Field label={label} hint={rest.hint}>
      <input value={value ?? ""} onChange={(e) => onChange(e.target.value)} required={rest.required} placeholder={rest.placeholder} />
    </Field>
  );
}

export function TextArea({ label, value, onChange }: { label: string; value: string | null | undefined; onChange: (v: string) => void }) {
  return (
    <Field label={label}>
      <textarea value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

export function NumberInput({ label, value, onChange, min = 0 }: { label: string; value: number; onChange: (v: number) => void; min?: number }) {
  return (
    <Field label={label}>
      <input type="number" min={min} step={1} value={value} onChange={(e) => onChange(Math.trunc(Number(e.target.value)))} />
    </Field>
  );
}

/** Edits MAD as text, stores integer centimes. */
export function MoneyInput({ label, value, onChange }: { label: string; value: number; onChange: (centimes: number) => void }) {
  const [text, setText] = useState(centimesToInput(value));
  const invalid = Number.isNaN(parseMAD(text));
  return (
    <Field label={`${label} (MAD)`}>
      <input
        inputMode="decimal"
        value={text}
        aria-invalid={invalid}
        className={invalid ? "border-red-500" : ""}
        onChange={(e) => {
          setText(e.target.value);
          const c = parseMAD(e.target.value);
          if (!Number.isNaN(c)) onChange(c);
        }}
      />
    </Field>
  );
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 font-normal">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

/** Signed direct upload to Cloudinary; the server verifies the returned signature on save. */
export function ImageUpload({
  folder,
  currentPublicId,
  onChange,
}: {
  folder: "categories" | "products" | "deals";
  currentPublicId: string | null;
  onChange: (image: ImageInput) => void;
}) {
  const [preview, setPreview] = useState(currentPublicId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setError(null);
    if (!file.type.startsWith("image/")) return setError("Choisissez une image");
    if (file.size > MAX_UPLOAD_BYTES) return setError("L'image doit faire moins de 8 Mo");
    setBusy(true);
    try {
      const sig = await getUploadSignatureAction({ folder });
      if (!sig.ok) return setError(sig.error);
      const { uploadUrl, apiKey, signature, ...params } = sig.data;
      const body = new FormData();
      body.append("file", file);
      body.append("api_key", apiKey);
      body.append("signature", signature);
      Object.entries(params).forEach(([k, v]) => body.append(k, String(v)));
      const res = await fetch(uploadUrl, { method: "POST", body }).then((r) => r.json());
      if (res.error) return setError(res.error.message);
      setPreview(res.public_id);
      onChange({ publicId: res.public_id, version: res.version, signature: res.signature, width: res.width, height: res.height });
    } catch {
      setError("Échec de l'envoi");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Field label="Image">
      <CloudImage publicId={preview} alt="" width={240} height={160} className="h-40 w-60 rounded-lg" />
      <input type="file" accept="image/*" disabled={busy} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      {preview && (
        <Button variant="secondary" onClick={() => { setPreview(null); onChange(null); }}>
          Retirer l&apos;image
        </Button>
      )}
      {busy && <p className="text-sm">Envoi…</p>}
      <ErrorText>{error}</ErrorText>
    </Field>
  );
}
