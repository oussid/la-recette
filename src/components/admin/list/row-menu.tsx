"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { EyeIcon, EyeOffIcon, MoreIcon, NoteIcon } from "@/components/icons";
import { IconButton } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useI18n } from "@/i18n/client";
import { useRouter } from "@/i18n/navigation";
import type { VisibilityEntity } from "@/lib/validators/menu";
import { setVisibilityAction } from "@/server/actions/admin";
import { GuardedLink } from "../shell/unsaved-changes";

/** "…" menu of a row: edit, and show on / hide from the menu. */
export function RowMenu({ entity, id, name, isActive, editHref }: { entity: VisibilityEntity; id: string; name: string; isActive: boolean; editHref: string }) {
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
        <DropdownMenuItem onSelect={toggleVisibility}>
          {isActive ? <EyeOffIcon /> : <EyeIcon />}
          {t(isActive ? "admin.list.hide" : "admin.list.show")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
