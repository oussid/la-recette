import Link from "next/link";
import { ChevronRightIcon, PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Row = { id: string; title: string; subtitle?: string; muted?: boolean };

/** An admin entity list: title with a "Nouveau" button, then one card per row linking to its form. */
export function AdminList({ title, rows, baseHref }: { title: string; rows: Row[]; baseHref: string }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h1>{title}</h1>
        <Button asChild size="sm">
          <Link href={`${baseHref}/new`}>
            <PlusIcon className="size-4" />
            Nouveau
          </Link>
        </Button>
      </div>
      {rows.length === 0 && <p className="py-6 text-center text-muted-foreground">Rien pour le moment.</p>}
      <ul className="space-y-2">
        {rows.map((r) => (
          <li key={r.id}>
            <Link href={`${baseHref}/${r.id}`} className="group block rounded-2xl">
              <Card size="sm" className={cn("transition hover:shadow-md", r.muted && "opacity-50")}>
                <CardContent className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{r.title}</p>
                    {r.subtitle && <p className="truncate text-sm text-muted-foreground">{r.subtitle}</p>}
                  </div>
                  <ChevronRightIcon className="text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                </CardContent>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
