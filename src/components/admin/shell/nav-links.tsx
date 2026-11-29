"use client";

import type { ReactNode } from "react";
import { CategoriesIcon, DealsIcon, OptionsIcon, OrdersIcon, ProductsIcon, SettingsIcon } from "@/components/icons";
import { IconButton } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import { usePathname } from "@/i18n/navigation";
import { activeSection, ADMIN_NAV, isDetailPath, TAB_SECTIONS, type AdminSectionId } from "@/lib/admin-nav";
import { cn } from "@/lib/utils";
import { GuardedLink } from "./unsaved-changes";

const ICONS: Record<AdminSectionId, typeof OrdersIcon> = {
  orders: OrdersIcon,
  products: ProductsIcon,
  categories: CategoriesIcon,
  deals: DealsIcon,
  modifiers: OptionsIcon,
  settings: SettingsIcon,
};

/** Extra content per section, streamed from the server (the pending-orders count). */
export type NavBadges = Partial<Record<AdminSectionId, ReactNode>>;

/** Sidebar navigation (desktop): grouped sections, the current one lit in brand yellow. */
export function SidebarNav({ badges = {} }: { badges?: NavBadges }) {
  const { t, messages } = useI18n();
  const labels = messages.admin.nav;
  const current = activeSection(usePathname())?.id;
  return (
    <nav aria-label={t("admin.name")} className="space-y-6">
      {ADMIN_NAV.map((group) => (
        <div key={group.id}>
          <p className="px-3 text-[0.6875rem] font-semibold uppercase tracking-wider text-white/40">{labels.groups[group.id]}</p>
          <ul className="mt-2 space-y-0.5">
            {group.sections.map((s) => {
              const Icon = ICONS[s.id];
              const active = s.id === current;
              return (
                <li key={s.id}>
                  <GuardedLink
                    href={s.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors focus-visible:outline-brand",
                      active ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5 hover:text-white",
                    )}
                  >
                    <Icon className={cn("size-[1.125rem]", active && "text-brand")} />
                    <span className="flex-1">{labels.sections[s.id]}</span>
                    {badges[s.id]}
                  </GuardedLink>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/**
 * Phone tab bar: one tab per everyday section (settings sit in the header). Record pages (an order, a form) bring their own
 * bottom action bar, so the tabs step aside there.
 */
export function BottomTabs({ badges = {} }: { badges?: NavBadges }) {
  const { t, messages } = useI18n();
  const pathname = usePathname();
  if (isDetailPath(pathname)) return null;
  const current = activeSection(pathname)?.id;
  return (
    <nav
      aria-label={t("admin.name")}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
    >
      <ul className="mx-auto grid max-w-xl auto-cols-fr grid-flow-col">
        {TAB_SECTIONS.map((s) => {
          const Icon = ICONS[s.id];
          const active = s.id === current;
          return (
            <li key={s.id}>
              <GuardedLink
                href={s.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-1 pb-2 pt-2.5 text-[0.6875rem] font-semibold transition-colors",
                  active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span className={cn("relative grid h-8 w-14 place-items-center rounded-full transition-colors", active && "bg-brand")}>
                  <Icon className="size-5" />
                  {badges[s.id] && <span className="absolute -end-0.5 -top-1">{badges[s.id]}</span>}
                </span>
                {messages.admin.nav.sections[s.id]}
              </GuardedLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Phone header shortcut to the settings, lit while there. */
export function SettingsShortcut() {
  const { messages } = useI18n();
  const active = activeSection(usePathname())?.id === "settings";
  return (
    <IconButton asChild label={messages.admin.nav.sections.settings} className={cn(active && "bg-brand hover:bg-brand")}>
      <GuardedLink href="/admin/settings" aria-current={active ? "page" : undefined}>
        <SettingsIcon />
      </GuardedLink>
    </IconButton>
  );
}
