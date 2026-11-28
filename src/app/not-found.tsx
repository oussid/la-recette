import { ButtonLink } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="space-y-3 text-center">
      <h1>Page introuvable</h1>
      <p className="text-neutral-500">Cette page n&apos;existe pas ou n&apos;est plus disponible.</p>
      <ButtonLink href="/">Retour à la carte</ButtonLink>
    </div>
  );
}
