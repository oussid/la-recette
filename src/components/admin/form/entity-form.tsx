"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import type { z } from "zod";
import { CheckIcon } from "@/components/icons";
import { ConfirmButton } from "@/components/confirm-button";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useAction, type ActionIssue } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { plural } from "@/lib/text";
import { GuardedLink, useUnsavedChanges } from "../shell/unsaved-changes";
import { FormErrorsProvider, toFieldErrors, type FieldErrors } from "./errors";
import { FormSection } from "./form-section";

type Failure = { ok: false; error: string; issues?: ActionIssue[] };
type SaveAction<D> = (input: { id?: string; data: D }) => Promise<{ ok: true; data: { id: string } | undefined } | Failure>;
type RemoveAction = (input: { id: string }) => Promise<{ ok: true; data: unknown } | Failure>;

/** Elements marked invalid by the fields, in page order. */
const INVALID = '[aria-invalid="true"], [data-invalid="true"]';

/**
 * The shell of every admin entity form: main sections beside an `aside`, a save bar that
 * follows the page, and a danger zone for deleting. It validates with `schema` before
 * sending (the same schema the server applies), shows each error on its field, warns
 * before leaving with unsaved edits, and stays on the page once saved.
 *
 * `media` (the record's photo) heads the side column; on narrow screens, where the side column
 * falls below the main sections, it moves up to the top of the page.
 *
 * Edit pages key the form on the record's `updatedAt`, so after a save the page refresh
 * remounts it with the stored data (new rows get their ids, the upload is consumed).
 */
export function EntityForm<D>({
  id,
  data,
  dirty,
  schema,
  save,
  remove,
  listHref,
  deletion,
  media,
  aside,
  children,
}: {
  id?: string;
  data: D;
  dirty: boolean;
  schema: z.ZodType;
  save: SaveAction<D>;
  remove?: RemoveAction;
  listHref: string;
  /** What deleting removes ("ce produit"), and why it can't be deleted yet, if so. */
  deletion?: { what: string; blockedReason?: string | null };
  media?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const saving = useAction();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const errorCount = Object.keys(errors).length;

  useUnsavedChanges(dirty && !saving.pending);

  // After a failed attempt, bring the first invalid field into view.
  useEffect(() => {
    if (!attempt) return;
    const first = form.current?.querySelector<HTMLElement>(INVALID);
    if (!first) return;
    // A field marks its wrapper too: focus the control inside it.
    const control = first.matches('[aria-invalid="true"]') ? first : (first.querySelector<HTMLElement>('[aria-invalid="true"]') ?? first);
    control.scrollIntoView({ behavior: "smooth", block: "center" });
    control.focus({ preventScroll: true });
  }, [attempt]);

  // ⌘S / Ctrl+S saves, whenever the save button could be pressed.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "s") return;
      e.preventDefault();
      if (form.current?.querySelector("button[type=submit]:not(:disabled)")) form.current.requestSubmit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function fail(issues: ActionIssue[], message: string | null) {
    setErrors(toFieldErrors(issues));
    setFormError(message);
    setAttempt((n) => n + 1);
  }

  function submit() {
    const parsed = schema.safeParse(data);
    if (!parsed.success) {
      return fail(parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })), null);
    }
    setErrors({});
    setFormError(null);
    saving.run(
      save,
      { id, data },
      (saved) => {
        toast.success(id ? "Modifications enregistrées" : "Créé avec succès");
        if (!id && saved) router.replace(`${listHref}/${saved.id}`);
        else router.refresh();
      },
      (error, issues) => {
        // Errors not tied to a field (a duplicate name…) are said in the bar and a toast.
        fail(issues, issues.length ? null : error);
        if (!issues.length) toast.error(error);
      },
    );
  }

  return (
    <FormErrorsProvider value={{ errors, clear: (name) => setErrors(({ [name]: _, ...rest }) => rest) }}>
      <form
        ref={form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="space-y-6"
      >
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-6">{children}</div>
          {(media || aside) && (
            // Below lg the wrapper dissolves (`contents`) so `media` can be ordered ahead of the main sections.
            <div className="contents lg:sticky lg:top-10 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:block lg:space-y-6">
              {media && <div className="order-first lg:order-none">{media}</div>}
              {aside && <div className="space-y-6">{aside}</div>}
            </div>
          )}
          {id && remove && deletion && <DangerZone id={id} remove={remove} listHref={listHref} {...deletion} />}
        </div>
        <SaveBar
          listHref={listHref}
          isNew={!id}
          dirty={dirty}
          pending={saving.pending}
          errorCount={errorCount}
          formError={formError}
        />
      </form>
    </FormErrorsProvider>
  );
}

/** Follows the bottom of the screen: where the form stands, and the save button. */
function SaveBar({ listHref, isNew, dirty, pending, errorCount, formError }: {
  listHref: string;
  isNew: boolean;
  dirty: boolean;
  pending: boolean;
  errorCount: number;
  formError: string | null;
}) {
  const status = pending ? (
    <span className="text-muted-foreground">Enregistrement…</span>
  ) : errorCount ? (
    <span className="font-medium text-destructive">{plural(errorCount, "champ")} à corriger</span>
  ) : formError ? (
    <span className="font-medium text-destructive">{formError}</span>
  ) : isNew ? (
    <span className="text-muted-foreground">Pas encore enregistré</span>
  ) : dirty ? (
    <span className="flex items-center gap-2 font-medium">
      <span aria-hidden className="size-2 rounded-full bg-amber-500" />
      Modifications non enregistrées
    </span>
  ) : (
    <span className="flex items-center gap-1.5 text-muted-foreground">
      <CheckIcon className="size-4 text-green-600" />
      Tout est enregistré
    </span>
  );

  return (
    <div
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl",
        "lg:sticky lg:bottom-6 lg:rounded-2xl lg:border-0 lg:px-5 lg:py-3 lg:shadow-lg lg:ring-1 lg:ring-border",
      )}
    >
      <div className="mx-auto flex max-w-5xl items-center gap-3">
        <p role="status" className="min-w-0 flex-1 truncate text-sm">
          {status}
        </p>
        <Button asChild variant="ghost" className="hidden sm:inline-flex">
          <GuardedLink href={listHref}>Annuler</GuardedLink>
        </Button>
        <Button type="submit" disabled={pending || (!isNew && !dirty)} className="min-w-32">
          {pending && <Spinner />}
          {isNew ? "Créer" : "Enregistrer"}
        </Button>
      </div>
    </div>
  );
}

/** Deleting, set apart at the end of the form; disabled with the reason while something still depends on the record. */
function DangerZone({ id, remove, listHref, what, blockedReason }: {
  id: string;
  remove: RemoveAction;
  listHref: string;
  what: string;
  blockedReason?: string | null;
}) {
  const router = useRouter();
  const { run, pending, error } = useAction();
  return (
    <div className="lg:col-start-1">
      <FormSection
        title="Supprimer"
        tone="danger"
        description={blockedReason ?? `Supprime définitivement ${what}. Pour le retirer de la carte sans le perdre, masquez-le plutôt.`}
      >
        <div className="flex flex-col items-start gap-2">
          <ConfirmButton
            confirm={{ title: `Supprimer ${what} ?`, description: "Cette action est irréversible.", confirmLabel: "Supprimer" }}
            onConfirm={() =>
              run(remove, { id }, () => {
                toast.success("Supprimé");
                router.push(listHref);
                router.refresh();
              })
            }
            disabled={pending || !!blockedReason}
            size="sm"
          >
            {pending && <Spinner />}
            Supprimer {what}
          </ConfirmButton>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      </FormSection>
    </div>
  );
}
