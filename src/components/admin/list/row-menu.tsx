"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { CopyIcon, EyeIcon, EyeOffIcon, MoreIcon, NoteIcon } from "@/components/icons";
import { IconButton } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useI18n } from "@/i18n/client";
import { useRouter } from "@/i18n/navigation";
import type { VisibilityEntity } from "@/lib/validators/menu";
import { setVisibilityAction } from "@/server/actions/admin";
import { GuardedLink } from "../shell/unsaved-changes";

type Duplicate = {
  action: (input: { id: string }) => Promise<{ ok: true; data: { id: string } } | { ok: false; error: string }>;
  /** Said once the copy exists. */
  done: string;
  /** Where the copy is edited, which opens next. */
  hrefOf: (copyId: string) => string;
};

/** "…" menu of a row: edit, duplicate (when given), and show on / hide from the menu. */
export function RowMenu({
  entity,
  id,
  name,
  isActive,
  editHref,
  duplicate,
}: {
  entity: VisibilityEntity;
  id: string;
  name: string;
  isActive: boolean;
  editHref: string;
  duplicate?: Duplicate;
}) {
  const router = useRouter();
  const { t } = useI18n();
  const [pending, startTransition] = useTransition();

  const toggleVisibility = () =>
    startTransition(async () => {
      const res = await setVisibilityAction({ entity, id, isActive: !isActive });
      if (!res.ok) return void toast.error(res.error);
      toast.success(t(isActive ? "admin.list.hiddenNow" : "admin.list.shown", { name }));
      router.refresh();
    });

  const makeCopy = (d: Duplicate) =>
    startTransition(async () => {
      const res = await d.action({ id });
      if (!res.ok) return void toast.error(res.error);
      toast.success(d.done);
      router.push(d.hrefOf(res.data.id));
    });

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <IconButton label={t("admin.list.actions", { name })} size="icon-sm" disabled={pending} className="text-muted-foreground">
          <MoreIcon />
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem asChild>
          <GuardedLink href={editHref}>
            <NoteIcon />
            {t("admin.list.edit")}
          </GuardedLink>
        </DropdownMenuItem>
        {duplicate && (
          <DropdownMenuItem onSelect={() => makeCopy(duplicate)}>
            <CopyIcon />
            {t("admin.list.duplicate")}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={toggleVisibility}>
          {isActive ? <EyeOffIcon /> : <EyeIcon />}
          {t(isActive ? "admin.list.hide" : "admin.list.show")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
