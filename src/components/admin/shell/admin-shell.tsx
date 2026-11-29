import { Suspense, type ReactNode } from "react";
import { BrandBadge } from "@/components/brand";
import { ExternalLinkIcon } from "@/components/icons";
import { LanguageSwitcher } from "@/components/language-switcher";
import { AccountSlot } from "@/components/layout/account-menu";
import { localizePath } from "@/i18n/paths";
import { getI18n } from "@/i18n/server";
import { RESTAURANT } from "@/lib/restaurant";
import { getCurrentUser } from "@/server/auth/session";
import { BottomTabs, SettingsShortcut, SidebarNav } from "./nav-links";
import { PendingOrdersBadge } from "./pending-orders-badge";
import { SignOutButton } from "./sign-out-button";
import { GuardedLink, UnsavedChangesProvider } from "./unsaved-changes";

/**
 * The back office frame. Desktop: an ink sidebar with the sections, content on a light
 * grey canvas. Phones: a slim header and a bottom tab bar. Static, apart from the badges
 * and the account, which stream in.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <UnsavedChangesProvider>
      <div className="min-h-dvh bg-muted/60 lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
        <Sidebar />
        <div className="min-w-0">
          <MobileHeader />
          <main className="mx-auto w-full max-w-5xl px-4 pb-32 pt-5 sm:px-6 lg:px-10 lg:pb-16 lg:pt-10">{children}</main>
        </div>
        <BottomTabs badges={{ orders: <Suspense fallback={null}><PendingOrdersBadge variant="tab" /></Suspense> }} />
      </div>
    </UnsavedChangesProvider>
  );
}

async function Brand({ inverted = false }: { inverted?: boolean }) {
  const { t } = await getI18n();
  return (
    <GuardedLink href="/admin/orders" className="flex min-w-0 items-center gap-3 rounded-xl">
      <BrandBadge className={inverted ? "bg-white/10" : undefined} />
      <span className="min-w-0 leading-tight">
        <span className="block truncate font-extrabold tracking-tight">{RESTAURANT.name}</span>
        <span className={inverted ? "block text-xs text-white/50" : "block text-xs text-muted-foreground"}>{t("admin.name")}</span>
      </span>
    </GuardedLink>
  );
}

async function Sidebar() {
  const { t, locale } = await getI18n();
  return (
    <aside className="sticky top-0 hidden h-dvh flex-col bg-ink px-3 py-5 text-white lg:flex">
      <div className="px-2">
        <Brand inverted />
      </div>
      <div className="mt-8 flex-1 overflow-y-auto">
        <SidebarNav badges={{ orders: <Suspense fallback={null}><PendingOrdersBadge variant="sidebar" /></Suspense> }} />
      </div>
      <div className="space-y-1 border-t border-white/10 pt-3">
        <a
          href={localizePath("/", locale)}
          target="_blank"
          rel="noreferrer"
          className="flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-white/60 transition-colors hover:bg-white/5 hover:text-white"
        >
          <ExternalLinkIcon className="size-[1.125rem]" />
          {t("admin.seeMenu")}
        </a>
        <div className="flex px-1 text-white/60 *:hover:bg-white/10 *:hover:text-white">
          <LanguageSwitcher />
        </div>
        <Suspense fallback={<div className="h-12" />}>
          <SidebarAccount />
        </Suspense>
      </div>
    </aside>
  );
}

async function SidebarAccount() {
  const user = await getCurrentUser();
  if (!user) return null;
  return (
    <div className="flex items-center gap-1">
      {/* Name and email lead to the account page (password change). */}
      <GuardedLink
        href="/account"
        className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-3 py-1.5 transition-colors hover:bg-white/5"
      >
        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-white/10 text-sm font-bold uppercase">
          {user.name.charAt(0)}
        </span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-sm font-semibold">{user.name}</span>
          <span className="block truncate text-xs text-white/50">{user.email}</span>
        </span>
      </GuardedLink>
      <SignOutButton />
    </div>
  );
}

function MobileHeader() {
  return (
    <header className="sticky top-0 z-30 h-(--header-h) bg-white/85 shadow-[0_1px_0_var(--color-border)] backdrop-blur-xl lg:hidden">
      <div className="mx-auto flex h-full max-w-5xl items-center gap-3 px-4 sm:px-6">
        <div className="me-auto min-w-0">
          <Brand />
        </div>
        <LanguageSwitcher />
        <SettingsShortcut />
        <AccountSlot />
      </div>
    </header>
  );
}
