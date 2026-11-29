/**
 * The admin sections, in sidebar order, grouped. Pure data (no components) so it can be
 * shared by the sidebar, the phone tab bar and tests; icons and labels
 * (`messages.admin.nav`) are picked by `id`. Paths are app paths, without a locale prefix.
 */
export type AdminSectionId = "orders" | "products" | "categories" | "deals" | "modifiers" | "settings";
export type AdminGroupId = "service" | "menu" | "customization" | "restaurant";

export type AdminSection = {
  id: AdminSectionId;
  /** Where the nav link goes. */
  href: string;
  /** Every route under this prefix belongs to the section. */
  base: string;
  /** Path segments after `/admin` that make up the section's list page (more is a detail page). */
  listDepth: number;
  /** Has a tab in the phone tab bar; the others are reached from the phone header. */
  tab: boolean;
};

const section = (id: AdminSectionId, href: string, { listDepth = 1, tab = true } = {}): AdminSection => ({
  id,
  href,
  base: `/admin/${id}`,
  listDepth,
  tab,
});

export const ADMIN_NAV: readonly { id: AdminGroupId; sections: readonly AdminSection[] }[] = [
  { id: "service", sections: [section("orders", "/admin/orders")] },
  {
    id: "menu",
    sections: [section("products", "/admin/products"), section("categories", "/admin/categories"), section("deals", "/admin/deals")],
  },
  // One entry for the three kinds of groups; the page has a tab per kind.
  { id: "customization", sections: [section("modifiers", "/admin/modifiers/sauce", { listDepth: 2 })] },
  { id: "restaurant", sections: [section("settings", "/admin/settings", { tab: false })] },
];

export const ADMIN_SECTIONS: readonly AdminSection[] = ADMIN_NAV.flatMap((g) => g.sections);

/** The sections of the phone tab bar. */
export const TAB_SECTIONS: readonly AdminSection[] = ADMIN_SECTIONS.filter((s) => s.tab);

/** The section `pathname` is in, if any. */
export function activeSection(pathname: string): AdminSection | undefined {
  return ADMIN_SECTIONS.find((s) => pathname === s.base || pathname.startsWith(`${s.base}/`));
}

/**
 * True on a record's page (an order, a form), which brings its own bottom action bar,
 * so the phone tab bar steps aside.
 */
export function isDetailPath(pathname: string): boolean {
  const s = activeSection(pathname);
  if (!s) return false;
  const depth = pathname.split("/").filter(Boolean).length - 1; // segments after "admin"
  return depth > s.listDepth;
}
