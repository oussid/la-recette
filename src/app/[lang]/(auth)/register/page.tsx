import { AuthPage } from "@/components/auth/auth-page";
import { pageTitle } from "@/i18n/server";

export const generateMetadata = pageTitle("register");

export default function RegisterPage() {
  return <AuthPage mode="register" />;
}
