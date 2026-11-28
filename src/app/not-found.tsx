import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { SearchIcon } from "@/components/icons";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <AppShell>
      <EmptyState
        heading="h1"
        icon={<SearchIcon />}
        title="Page introuvable"
        action={
          <Button asChild size="lg">
            <Link href="/">Retour à la carte</Link>
          </Button>
        }
      >
        Cette page n&apos;existe pas ou n&apos;est plus disponible.
      </EmptyState>
    </AppShell>
  );
}
