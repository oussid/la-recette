"use client";

import { useRouter } from "next/navigation";
import { LogOutIcon } from "@/components/icons";
import { IconButton } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();
  return (
    <IconButton
      label="Se déconnecter"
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
