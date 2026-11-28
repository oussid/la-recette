"use client";

import { usePathname } from "next/navigation";
import { ChipStrip } from "@/components/chip-strip";
import { MODIFIER_KIND_LABELS, MODIFIER_KINDS } from "@/lib/modifier-kinds";

const LINKS = [
  ["/admin/orders", "Commandes"],
  ["/admin/categories", "Catégories"],
  ["/admin/products", "Produits"],
  ...MODIFIER_KINDS.map((k) => [`/admin/modifiers/${k}`, MODIFIER_KIND_LABELS[k]] as const),
  ["/admin/deals", "Offres"],
] as const;

/** The admin sections, with the one being viewed (or edited inside) highlighted. */
export function AdminNav() {
  const pathname = usePathname();
  return (
    <ChipStrip
      label="Administration"
      chips={LINKS.map(([href, label]) => ({ href, label, active: pathname === href || pathname.startsWith(`${href}/`) }))}
    />
  );
}
