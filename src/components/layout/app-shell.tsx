import type { ReactNode } from "react";
import { BrandBadge } from "@/components/brand";
import { HeaderBar } from "@/components/header-bar";
import { Link } from "@/i18n/navigation";
import { RESTAURANT } from "@/lib/restaurant";
import { HeaderActions } from "./header-actions";

/** Header + centred content column for every page except the menu (which has its own store header). */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <>
      <HeaderBar>
        <Link href="/" className="me-auto flex items-center gap-2.5 rounded-xl text-lg font-extrabold tracking-tight">
          <BrandBadge />
          {RESTAURANT.name}
        </Link>
        <HeaderActions />
      </HeaderBar>
      <main className="mx-auto w-full max-w-2xl p-4">{children}</main>
    </>
  );
}
