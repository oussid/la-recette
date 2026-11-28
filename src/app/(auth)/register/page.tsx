import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";

export const metadata: Metadata = { title: "Créer un compte" };

export default function RegisterPage() {
  return <AuthPage mode="register" />;
}
