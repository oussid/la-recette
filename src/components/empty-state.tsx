import type { ReactNode } from "react";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

/** Centred icon, title and message: empty lists, missing pages, finished flows. */
export function EmptyState({
  icon,
  title,
  children,
  action,
  tone = "default",
  heading = "h2",
}: {
  icon: ReactNode;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  tone?: "default" | "success" | "destructive";
  /** "h1" when the state is the whole page. */
  heading?: "h1" | "h2";
}) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant={tone}>{icon}</EmptyMedia>
        {heading === "h1" ? (
          <EmptyTitle asChild>
            <h1>{title}</h1>
          </EmptyTitle>
        ) : (
          <EmptyTitle>{title}</EmptyTitle>
        )}
        {children && <EmptyDescription>{children}</EmptyDescription>}
      </EmptyHeader>
      {action && <EmptyContent>{action}</EmptyContent>}
    </Empty>
  );
}
