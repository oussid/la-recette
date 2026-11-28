import Link from "next/link";
import { connection } from "next/server";
import { CloudImage } from "@/components/cloud-image";
import { Card } from "@/components/ui";
import { formatMAD } from "@/lib/money";
import { getMenu, isDealLive } from "@/server/services/menu";

export default async function MenuPage() {
  await connection(); // render per request (menu data itself is cached)
  const { categories, deals } = await getMenu();
  const liveDeals = deals.filter((d) => isDealLive(d));

  return (
    <div className="space-y-6">
      {liveDeals.length > 0 && (
        <section className="space-y-2">
          <h2>Offres</h2>
          <div className="flex snap-x gap-3 overflow-x-auto pb-2">
            {liveDeals.map((d) => (
              <Link key={d.id} href={`/deal/${d.slug}`} className="w-56 shrink-0 snap-start">
                <Card>
                  <CloudImage publicId={d.imagePublicId} alt={d.name} width={224} height={140} className="mb-2 h-32 w-full rounded-lg" />
                  <p className="font-semibold">{d.name}</p>
                  <p className="text-sm text-neutral-500">{d.description}</p>
                  <p className="font-semibold text-orange-600">{formatMAD(d.price)}</p>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      <nav className="flex gap-2 overflow-x-auto">
        {categories.map((c) => (
          <a key={c.id} href={`#${c.slug}`} className="shrink-0 rounded-full bg-white px-3 py-1 text-sm shadow-sm">
            {c.name}
          </a>
        ))}
      </nav>

      {categories.map((c) => (
        <section key={c.id} id={c.slug} className="scroll-mt-16 space-y-2">
          <h2>{c.name}</h2>
          {c.products.map((p) => (
            <Link key={p.id} href={`/product/${p.slug}`} className={p.isAvailable ? "" : "pointer-events-none opacity-50"}>
              <Card className="mb-2 flex gap-3">
                <div className="flex-1">
                  <p className="font-semibold">{p.name}</p>
                  {p.description && <p className="line-clamp-2 text-sm text-neutral-500">{p.description}</p>}
                  <p className="text-sm font-semibold">{p.isAvailable ? formatMAD(p.basePrice) : "Épuisé"}</p>
                </div>
                <CloudImage publicId={p.imagePublicId} alt={p.name} width={96} height={96} sizes="96px" className="h-24 w-24 rounded-lg" />
              </Card>
            </Link>
          ))}
        </section>
      ))}

      {categories.length === 0 && <p className="text-neutral-500">La carte est vide pour le moment.</p>}
    </div>
  );
}
