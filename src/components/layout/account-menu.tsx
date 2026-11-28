import Link from "next/link";
import { Suspense } from "react";
import { UserIcon } from "@/components/icons";
import { IconButton } from "@/components/ui/button";
import { getCurrentUser } from "@/server/auth/session";
import { AccountDropdown } from "./account-dropdown";

async function AccountMenu() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <IconButton label="Se connecter" asChild>
        <Link href="/login">
          <UserIcon />
        </Link>
      </IconButton>
    );
  }
  return <AccountDropdown name={user.name} email={user.email} isAdmin={user.role === "admin"} />;
}

/** Account entry for any header; reads the session, so it streams in behind a same-size placeholder. */
export function AccountSlot() {
  return (
    <Suspense fallback={<span aria-hidden className="size-11" />}>
      <AccountMenu />
    </Suspense>
  );
}
