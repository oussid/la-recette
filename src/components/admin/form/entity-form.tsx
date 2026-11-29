"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { toast } from "sonner";
import type { z } from "zod";
import { ConfirmButton } from "@/components/confirm-button";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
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
  return (
    <AdminForm
      {...form}
      save={(data) => save({ id, data })}
      onSaved={(saved) => {
        if (!id && saved) router.replace(`${listHref}/${saved.id}`);
        else router.refresh();
      }}
      savedMessage={id ? "Modifications enregistrées" : "Créé avec succès"}
      isNew={!id}
      cancel={
        <Button asChild variant="ghost">
          <GuardedLink href={listHref}>Annuler</GuardedLink>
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
  const { run, pending, error } = useAction();
  return (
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
  );
}
