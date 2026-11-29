import { connection } from "next/server";
import { Suspense } from "react";
import { ActionPill } from "@/components/header-bar";
import { LanguageSwitcher } from "@/components/language-switcher";
import { MenuSearch } from "@/components/menu/menu-search";
import { getI18n } from "@/i18n/server";
import { toMenuSections } from "@/lib/menu";
import { getMenu } from "@/server/services/menu";
import { AccountSlot } from "./account-menu";
import { CartButton } from "./cart-button";

/** The one set of header actions, in the same order on every page: search, language, account, cart. */
export function HeaderActions() {
  return (
    <ActionPill>
      <SearchSlot />
      <LanguageSwitcher />
      <AccountSlot />
      <CartButton />
    </ActionPill>
  );
}

async function SearchableMenu() {
  await connection(); // deal schedules are checked per request (the menu data itself is cached)
  const items = toMenuSections(await getMenu(), await getI18n()).flatMap((s) => s.items);
  return <MenuSearch items={items} />;
}

/** Menu search for any header; streams in behind a same-size placeholder. */
function SearchSlot() {
  return (
    <Suspense fallback={<span aria-hidden className="size-11" />}>
      <SearchableMenu />
    </Suspense>
  );
}
