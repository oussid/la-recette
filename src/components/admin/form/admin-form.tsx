"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import type { z } from "zod";
import { CheckIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useI18n } from "@/i18n/client";
import { validate } from "@/i18n/zod";
import { useAction, type ActionIssue } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { useUnsavedChanges } from "../shell/unsaved-changes";
import { FormErrorsProvider, toFieldErrors, type FieldErrors } from "./errors";

export type Failure = { ok: false; error: string; issues?: ActionIssue[] };
type Result<T> = { ok: true; data: T } | Failure;

/** Elements marked invalid by the fields, in page order. */
const INVALID = '[aria-invalid="true"], [data-invalid="true"]';

/**
 * The shell of every admin form: main sections beside an `aside`, and a save bar that
 * follows the page. It validates with `schema` before sending (the same schema the server
 * applies), shows each error on its field, warns before leaving with unsaved edits, and
 * saves with ⌘S / Ctrl+S.
 *
 * `media` (the record's photo) heads the side column; on narrow screens, where the side column
 * falls below the main sections, it moves up to the top of the page. `footer` closes the
 * main column (a danger zone).
 */
export function AdminForm<D, T>({
  data,
  dirty,
  schema,
  save,
  onSaved,
  savedMessage,
  isNew = false,
  cancel,
  media,
  aside,
  footer,
  children,
}: {
  data: D;
  dirty: boolean;
  schema: z.ZodType;
  save: (data: D) => Promise<Result<T>>;
  onSaved: (result: T) => void;
  savedMessage: string;
  /** Not saved yet: the button says "Créer" and works before any edit. */
  isNew?: boolean;
  /** The way out of the edits, beside the save button. */
  cancel: ReactNode;
  media?: ReactNode;
  aside?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const i18n = useI18n();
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
    const parsed = validate(schema, data, i18n);
    if (!parsed.success) return fail(parsed.issues, null);
    setErrors({});
    setFormError(null);
    saving.run(
      save,
      data,
      (saved) => {
        toast.success(savedMessage);
        onSaved(saved);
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
          {footer && <div className="lg:col-start-1">{footer}</div>}
        </div>
        <SaveBar
          cancel={cancel}
          isNew={isNew}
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
function SaveBar({ cancel, isNew, dirty, pending, errorCount, formError }: {
  cancel: ReactNode;
  isNew: boolean;
  dirty: boolean;
  pending: boolean;
  errorCount: number;
  formError: string | null;
}) {
  const { t } = useI18n();
  const status = pending ? (
    <span className="text-muted-foreground">{t("admin.form.saving")}</span>
  ) : errorCount ? (
    <span className="font-medium text-destructive">{t("admin.form.errors", { count: errorCount })}</span>
  ) : formError ? (
    <span className="font-medium text-destructive">{formError}</span>
  ) : isNew ? (
    <span className="text-muted-foreground">{t("admin.form.notSaved")}</span>
  ) : dirty ? (
    <span className="flex items-center gap-2 font-medium">
      <span aria-hidden className="size-2 rounded-full bg-amber-500" />
      {t("admin.form.unsaved")}
    </span>
  ) : (
    <span className="flex items-center gap-1.5 text-muted-foreground">
      <CheckIcon className="size-4 text-green-600" />
      {t("admin.form.allSaved")}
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
        <div className="hidden sm:contents">{cancel}</div>
        <Button type="submit" disabled={pending || (!isNew && !dirty)} className="min-w-32">
          {pending && <Spinner />}
          {t(isNew ? "admin.form.create" : "admin.form.save")}
        </Button>
      </div>
    </div>
  );
}
