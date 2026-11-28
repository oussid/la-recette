import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A titled card grouping related fields of a form. `action` sits at the end of the title line. */
export function FormSection({
  title,
  description,
  action,
  tone = "default",
  children,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  tone?: "default" | "danger";
  children: ReactNode;
}) {
  return (
    <section className={cn("rounded-2xl bg-card shadow-sm ring-1", tone === "danger" ? "ring-red-200" : "ring-border")}>
      <header className="flex items-start justify-between gap-4 px-5 pt-5 sm:px-6">
        <div className="min-w-0">
          <h2 className={cn("text-base font-bold", tone === "danger" && "text-destructive")}>{title}</h2>
          {description && <div className="mt-1 text-sm leading-snug text-muted-foreground">{description}</div>}
        </div>
        {action}
      </header>
      <div className="space-y-5 p-5 sm:px-6">{children}</div>
    </section>
  );
}
