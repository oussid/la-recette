"use client";

import type { ReactNode } from "react";
import { toast } from "sonner";
import type { z } from "zod";
import { ConfirmButton } from "@/components/confirm-button";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useI18n } from "@/i18n/client";
import { useRouter } from "@/i18n/navigation";
import { useAction } from "@/lib/use-action";
import { GuardedLink } from "../shell/unsaved-changes";
import { AdminForm, type Failure } from "./admin-form";
import { FormSection } from "./form-section";

type SaveAction<D> = (input: { id?: string; data: D }) => Promise<{ ok: true; data: { id: string } | undefined } | Failure>;
type RemoveAction = (input: { id: string }) => Promise<{ ok: true; data: unknown } | Failure>;

/**
 * The form of a catalog record (`AdminForm`), creating or updating it, with a danger zone
 * for deleting. It stays on the page once saved; a new record moves to its own URL.
 *
 * Edit pages key the form on the record's `updatedAt`, so after a save the page refresh
 * remounts it with the stored data (new rows get their ids, the upload is consumed).
 */
export function EntityForm<D>({
  id,
  save,
  remove,
  listHref,
  deletion,
  ...form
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
  const { t } = useI18n();
  return (
    <AdminForm
      {...form}
      save={(data) => save({ id, data })}
      onSaved={(saved) => {
        if (!id && saved) router.replace(`${listHref}/${saved.id}`);
        else router.refresh();
      }}
      savedMessage={t(id ? "admin.form.saved" : "admin.form.created")}
      isNew={!id}
      cancel={
        <Button asChild variant="ghost">
          <GuardedLink href={listHref}>{t("admin.form.cancel")}</GuardedLink>
        </Button>
      }
      footer={id && remove && deletion && <DangerZone id={id} remove={remove} listHref={listHref} {...deletion} />}
    />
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
  const { t } = useI18n();
  const { run, pending, error } = useAction();
  return (
    <FormSection title={t("admin.form.delete.title")} tone="danger" description={blockedReason ?? t("admin.form.delete.hint", { what })}>
      <div className="flex flex-col items-start gap-2">
        <ConfirmButton
          confirm={{
            title: t("admin.form.delete.confirm", { what }),
            description: t("admin.form.delete.irreversible"),
            confirmLabel: t("admin.form.delete.action"),
          }}
          onConfirm={() =>
            run(remove, { id }, () => {
              toast.success(t("admin.form.delete.done"));
              router.push(listHref);
              router.refresh();
            })
          }
          disabled={pending || !!blockedReason}
          size="sm"
        >
          {pending && <Spinner />}
          {t("admin.form.delete.button", { what })}
        </ConfirmButton>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
    </FormSection>
  );
}
