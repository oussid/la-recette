import Link from "next/link";
import { Suspense } from "react";
import { UserIcon } from "@/components/icons";
import { PopoverPanel } from "@/components/popover-panel";
import { SignOutButton } from "@/components/sign-out-button";
import { IconButton, IconLink } from "@/components/ui";
import { getCurrentUser } from "@/server/auth/session";

const MENU_ID = "account-menu";
const itemClass = "flex w-full items-center rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors hover:bg-surface-2";

async function AccountMenu() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <IconLink href="/login" label="Se connecter">
        <UserIcon />
      </IconLink>
    );
  }
  return (
    <>
      <IconButton label="Mon compte" popoverTarget={MENU_ID}>
        <UserIcon />
      </IconButton>
      <PopoverPanel id={MENU_ID} label="Mon compte">
        <p className="truncate px-3 pb-2 pt-1.5 text-xs text-muted">{user.email}</p>
        <Link href="/orders" className={itemClass}>Mes commandes</Link>
        {user.role === "admin" && <Link href="/admin" className={itemClass}>Administration</Link>}
        <SignOutButton className={`${itemClass} text-muted`} />
      </PopoverPanel>
    </>
  );
}

/** Account entry for any header; reads the session, so it streams in behind a same-size placeholder. */
export function AccountSlot() {
  return (
    <Suspense fallback={<span aria-hidden className="size-11" />}>
      <AccountMenu />
    </Suspense>
  );
}
