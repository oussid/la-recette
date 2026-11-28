/**
 * The admin sections, in sidebar order, grouped. Pure data (no components) so it can be
 * shared by the sidebar, the phone tab bar and tests; icons are picked by `id`.
 */
export type AdminSectionId = "orders" | "products" | "categories" | "deals" | "modifiers";

export type AdminSection = {
  id: AdminSectionId;
  label: string;
  /** Where the nav link goes. */
  href: string;
  /** Every route under this prefix belongs to the section. */
  base: string;
  /** Path segments after `/admin` that make up the section's list page (more is a detail page). */
  listDepth: number;
};

const section = (id: AdminSectionId, label: string, href: string, listDepth = 1): AdminSection => ({
  id,
  label,
  href,
  base: `/admin/${id}`,
  listDepth,
});

export const ADMIN_NAV: readonly { title: string; sections: readonly AdminSection[] }[] = [
  { title: "Service", sections: [section("orders", "Commandes", "/admin/orders")] },
  {
    title: "Carte",
    sections: [
      section("products", "Produits", "/admin/products"),
      section("categories", "Catégories", "/admin/categories"),
      section("deals", "Offres", "/admin/deals"),
    ],
  },
  // One entry for the three kinds of groups; the page has a tab per kind.
  { title: "Personnalisation", sections: [section("modifiers", "Options", "/admin/modifiers/sauce", 2)] },
];

export const ADMIN_SECTIONS: readonly AdminSection[] = ADMIN_NAV.flatMap((g) => g.sections);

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
