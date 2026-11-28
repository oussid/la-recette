"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { EyeIcon, EyeOffIcon, MoreIcon, NoteIcon } from "@/components/icons";
import { IconButton } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { VisibilityEntity } from "@/lib/validators/menu";
import { setVisibilityAction } from "@/server/actions/admin";
import { GuardedLink } from "../shell/unsaved-changes";

/** "…" menu of a row: edit, and show on / hide from the menu. */
export function RowMenu({ entity, id, name, isActive, editHref }: { entity: VisibilityEntity; id: string; name: string; isActive: boolean; editHref: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const toggleVisibility = () =>
    startTransition(async () => {
      const res = await setVisibilityAction({ entity, id, isActive: !isActive });
      if (!res.ok) return void toast.error(res.error);
      toast.success(isActive ? `${name} est masqué de la carte` : `${name} est visible sur la carte`);
      router.refresh();
    });

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <IconButton label={`Actions : ${name}`} size="icon-sm" disabled={pending} className="text-muted-foreground">
          <MoreIcon />
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem asChild>
          <GuardedLink href={editHref}>
            <NoteIcon />
            Modifier
          </GuardedLink>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={toggleVisibility}>
          {isActive ? <EyeOffIcon /> : <EyeIcon />}
          {isActive ? "Masquer de la carte" : "Afficher sur la carte"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
