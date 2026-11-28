import Link from "next/link";
import type { ReactNode } from "react";
import { PlusIcon, SearchIcon } from "@/components/icons";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";

/** Nothing created yet: what the list is for, and the button to create the first one. */
export function ListEmpty({ icon, title, children, createHref, createLabel }: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
  createHref: string;
  createLabel: string;
}) {
  return (
    <div className="rounded-2xl bg-card ring-1 ring-border">
      <EmptyState
        icon={icon}
        title={title}
        action={
          <Button asChild>
            <Link href={createHref}>
              <PlusIcon />
              {createLabel}
            </Link>
          </Button>
        }
      >
        {children}
      </EmptyState>
    </div>
  );
}

/** The search or filters match nothing. */
export function NoResults({ onReset }: { onReset: () => void }) {
  return (
    <div className="rounded-2xl bg-card ring-1 ring-border">
      <EmptyState
        icon={<SearchIcon />}
        title="Aucun résultat"
        action={
          <Button variant="secondary" onClick={onReset}>
            Réinitialiser les filtres
          </Button>
        }
      >
        Essayez un autre mot ou retirez les filtres.
      </EmptyState>
    </div>
  );
}
