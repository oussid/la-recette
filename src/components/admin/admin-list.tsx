import Link from "next/link";
import { ButtonLink, Card } from "@/components/ui";

type Row = { id: string; title: string; subtitle?: string; muted?: boolean };

export function AdminList({ title, rows, baseHref }: { title: string; rows: Row[]; baseHref: string }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h1>{title}</h1>
        <ButtonLink href={`${baseHref}/new`}>Nouveau</ButtonLink>
      </div>
      {rows.length === 0 && <p className="text-neutral-500">Rien pour le moment.</p>}
      {rows.map((r) => (
        <Link key={r.id} href={`${baseHref}/${r.id}`} className="block">
          <Card className={r.muted ? "opacity-50" : ""}>
            <p className="font-semibold">{r.title}</p>
            {r.subtitle && <p className="text-sm text-neutral-500">{r.subtitle}</p>}
          </Card>
        </Link>
      ))}
    </div>
  );
}
