import { connection } from "next/server";
import { AccountSlot } from "@/components/layout/account-menu";
import { CartBar } from "@/components/menu/cart-bar";
import { CategoryTabs } from "@/components/menu/category-tabs";
import { MenuItemRow } from "@/components/menu/menu-item-row";
import { MenuSearch } from "@/components/menu/menu-search";
import { StoreHeader } from "@/components/menu/store-header";
import { StoreHero } from "@/components/menu/store-hero";
import { toMenuSections, type MenuSection } from "@/lib/menu";
import { getMenu } from "@/server/services/menu";

/** Rows whose photos may be visible on first paint: loaded eagerly for LCP. */
const ABOVE_THE_FOLD_ROWS = 2;

export default async function MenuPage() {
  await connection(); // render per request (menu data itself is cached; deal schedules are checked now)
  const sections = toMenuSections(await getMenu());

  return (
    <>
      <StoreHeader
        actions={
          <>
            <MenuSearch items={sections.flatMap((s) => s.items)} />
            <AccountSlot />
          </>
        }
      >
        <StoreHero />
      </StoreHeader>

      {sections.length > 0 ? (
        <>
          <CategoryTabs tabs={sections.map(({ id, name }) => ({ id, name }))} />
          <main className="mx-auto max-w-2xl px-4 pb-32">
            {sections.map((s, i) => (
              <MenuSectionList key={s.id} section={s} eagerImages={i === 0 ? ABOVE_THE_FOLD_ROWS : 0} />
            ))}
          </main>
        </>
      ) : (
        <main className="mx-auto max-w-2xl px-4 py-16 text-center text-muted">La carte est vide pour le moment.</main>
      )}

      <CartBar />
    </>
  );
}

function MenuSectionList({ section, eagerImages }: { section: MenuSection; eagerImages: number }) {
  const titleId = `${section.id}-title`;
  return (
    <section id={section.id} aria-labelledby={titleId} tabIndex={-1} className="scroll-mt-(--sticky-offset) outline-none">
      <h2 id={titleId} className="pb-1 pt-8 text-2xl font-bold tracking-tight">
        {section.name}
      </h2>
      {section.items.map((item, i) => (
        <MenuItemRow key={item.key} id={item.key} item={item} eager={i < eagerImages} />
      ))}
    </section>
  );
}
