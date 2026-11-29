import { EmptyState } from "@/components/empty-state";
import { SearchIcon } from "@/components/icons";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getI18n } from "@/i18n/server";

export default async function NotFound() {
  const { messages } = await getI18n();
  return (
    <AppShell>
      <EmptyState
        heading="h1"
        icon={<SearchIcon />}
        title={messages.meta.titles.notFound}
        action={
          <Button asChild size="lg">
            <Link href="/">{messages.nav.backToMenu}</Link>
          </Button>
        }
      >
        {messages.meta.notFound.text}
      </EmptyState>
    </AppShell>
  );
}
