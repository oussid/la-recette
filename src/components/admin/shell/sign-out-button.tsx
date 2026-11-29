"use client";

import { LogOutIcon } from "@/components/icons";
import { IconButton } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import { useRouter } from "@/i18n/navigation";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();
  const { t } = useI18n();
  return (
    <IconButton
      label={t("admin.signOut")}
      size="icon-sm"
      className="text-white/60 hover:bg-white/10 hover:text-white"
      onClick={async () => {
        await authClient.signOut();
        router.push("/");
        router.refresh();
      }}
    >
      <LogOutIcon className="size-[1.125rem]" />
    </IconButton>
  );
}
