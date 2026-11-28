"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { CloudImage } from "@/components/cloud-image";
import { ImageIcon } from "@/components/icons";
import { ConfirmButton } from "@/components/confirm-button";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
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

/** Save / delete shell shared by every admin entity form: toasts on success, asks before deleting. */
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
  const done = (message: string) => () => {
    toast.success(message);
    router.push(listHref);
    router.refresh();
  };
  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        run(save, { id, data }, done("Enregistré"));
      }}
    >
      {children}
      <FieldError>{error}</FieldError>
      <div className="flex items-center gap-2 border-t border-border pt-5">
        <Button type="submit" disabled={pending}>
          {pending && <Spinner />}
          Enregistrer
        </Button>
        <Button asChild variant="ghost">
          <Link href={listHref}>Annuler</Link>
        </Button>
        {id && remove && (
          <div className="ml-auto">
            <ConfirmButton
              confirm={{ title: "Supprimer définitivement ?", description: "Cette action est irréversible.", confirmLabel: "Supprimer" }}
              onConfirm={() => run(remove, { id }, done("Supprimé"))}
              disabled={pending}
            >
              Supprimer
            </ConfirmButton>
          </div>
        )}
      </div>
    </form>
  );
}

export function TextInput({
  label,
  value,
  onChange,
  hint,
  ...rest
}: {
  label: string;
  value: string | null | undefined;
  onChange: (v: string) => void;
  required?: boolean;
  placeholder?: string;
  hint?: string;
}) {
  const id = useId();
  return (
    <FormField label={label} htmlFor={id} hint={hint}>
      <Input id={id} value={value ?? ""} onChange={(e) => onChange(e.target.value)} {...rest} />
    </FormField>
  );
}

export function TextArea({ label, value, onChange }: { label: string; value: string | null | undefined; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <FormField label={label} htmlFor={id}>
      <Textarea id={id} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
    </FormField>
  );
}

export function NumberInput({ label, value, onChange, min = 0 }: { label: string; value: number; onChange: (v: number) => void; min?: number }) {
  const id = useId();
  return (
    <FormField label={label} htmlFor={id}>
      <Input id={id} type="number" inputMode="numeric" min={min} step={1} value={value} onChange={(e) => onChange(Math.trunc(Number(e.target.value)))} />
    </FormField>
  );
}

/** Edits MAD as text, stores integer centimes. Flags input it can't read as an amount. */
export function MoneyInput({
  label,
  value,
  onChange,
  hideLabel,
}: {
  label: string;
  value: number;
  onChange: (centimes: number) => void;
  hideLabel?: boolean;
}) {
  const id = useId();
  const [text, setText] = useState(centimesToInput(value));
  const invalid = Number.isNaN(parseMAD(text));
  return (
    <FormField label={label} htmlFor={id} hideLabel={hideLabel} error={invalid ? "Montant invalide, ex. 45 ou 45,50" : null}>
      <InputGroup>
        <InputGroupInput
          id={id}
          inputMode="decimal"
          value={text}
          aria-invalid={invalid}
          onChange={(e) => {
            setText(e.target.value);
            const c = parseMAD(e.target.value);
            if (!Number.isNaN(c)) onChange(c);
          }}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupText>MAD</InputGroupText>
        </InputGroupAddon>
      </InputGroup>
    </FormField>
  );
}

/** On/off setting: the whole row is the label, the switch sits at its end. */
export function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  const id = useId();
  return (
    <Field orientation="horizontal" className="rounded-xl bg-muted px-4 py-3">
      <FieldLabel htmlFor={id} className="flex-1 flex-col items-start gap-0.5">
        {label}
        {hint && <span className="text-xs font-normal text-muted-foreground">{hint}</span>}
      </FieldLabel>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </Field>
  );
}

/** Pick one of `options`: a styled dropdown that still works with keyboard and screen readers. */
export function SelectInput({
  label,
  value,
  onChange,
  options,
  placeholder = "Choisir…",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
}) {
  const id = useId();
  return (
    <FormField label={label} htmlFor={id}>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent position="popper">
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FormField>
  );
}

/** <input type="datetime-local"> value in local time. */
const toLocal = (d: Date | null | undefined) =>
  d ? new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16) : "";

export function DateTimeInput({ label, value, onChange }: { label: string; value: Date | null; onChange: (v: Date | null) => void }) {
  const id = useId();
  return (
    <FormField label={label} htmlFor={id}>
      <Input id={id} type="datetime-local" value={toLocal(value)} onChange={(e) => onChange(e.target.value ? new Date(e.target.value) : null)} />
    </FormField>
  );
}

/** A tickable row, for picking several items from a list. `children` shows when ticked. */
export function CheckboxRow({
  label,
  checked,
  onChange,
  children,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  children?: ReactNode;
}) {
  const id = useId();
  return (
    <div className="flex min-h-12 items-center gap-3">
      <Checkbox id={id} checked={checked} onCheckedChange={(v) => onChange(v === true)} />
      <FieldLabel htmlFor={id} className="flex-1 font-medium">
        {label}
      </FieldLabel>
      {checked && children}
    </div>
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
  const id = useId();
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
    <FormField label="Image" htmlFor={id} error={error} hint={busy ? "Envoi…" : "JPG ou PNG, 8 Mo max."}>
      {preview && <CloudImage publicId={preview} alt="" width={240} height={160} className="h-40 w-60 rounded-xl" />}
      <div className="flex flex-wrap items-center gap-2">
        {/* The real file input stays focusable but hidden; the button-styled label opens it. */}
        <input
          id={id}
          type="file"
          accept="image/*"
          disabled={busy}
          onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
          className="peer sr-only"
        />
        <Button asChild variant="secondary" className="cursor-pointer peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring peer-disabled:pointer-events-none peer-disabled:opacity-50">
          <label htmlFor={id}>
            {busy ? <Spinner /> : <ImageIcon />}
            {preview ? "Remplacer l'image" : "Choisir une image"}
          </label>
        </Button>
        {preview && (
          <Button
            variant="secondary"
            onClick={() => {
              setPreview(null);
              onChange(null);
            }}
          >
            Retirer l&apos;image
          </Button>
        )}
      </div>
    </FormField>
  );
}
