import Link from "next/link";
import type { ReactNode } from "react";
import { BrandMark } from "@/components/brand";
import { ActionPill, HeaderBar } from "@/components/header-bar";
import { RESTAURANT } from "@/lib/restaurant";
import { AccountSlot } from "./account-menu";
import { CartButton } from "./cart-button";

/** Header + centred content column for every page except the menu (which has its own store header). */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <>
      <HeaderBar>
        <Link href="/" className="mr-auto flex items-center gap-2.5 rounded-xl text-lg font-extrabold tracking-tight">
          <BrandMark />
          {RESTAURANT.name}
        </Link>
        <ActionPill>
          <AccountSlot />
          <CartButton />
        </ActionPill>
      </HeaderBar>
      <main className="mx-auto w-full max-w-2xl p-4">{children}</main>
    </>
  );
}
