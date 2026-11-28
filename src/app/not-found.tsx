import { AppShell } from "@/components/layout/app-shell";
import { ButtonLink } from "@/components/ui";

export default function NotFound() {
  return (
    <AppShell>
      <div className="space-y-3 py-12 text-center">
        <h1>Page introuvable</h1>
        <p className="text-muted">Cette page n&apos;existe pas ou n&apos;est plus disponible.</p>
        <ButtonLink href="/">Retour à la carte</ButtonLink>
      </div>
    </AppShell>
  );
}
