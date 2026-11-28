import Link from "next/link";
import { getCurrentUser } from "@/server/auth/session";
import { SignOutButton } from "./sign-out-button";

export async function AccountLinks() {
  const user = await getCurrentUser();
  if (!user) return <Link href="/login" className="text-sm">Se connecter</Link>;
  return (
    <nav className="flex items-center gap-3 text-sm">
      {user.role === "admin" && <Link href="/admin">Admin</Link>}
      <Link href="/orders">Mes commandes</Link>
      <SignOutButton />
    </nav>
  );
}
