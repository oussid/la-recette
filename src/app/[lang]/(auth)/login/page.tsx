import { AuthPage } from "@/components/auth/auth-page";
import { pageTitle } from "@/i18n/server";

export const generateMetadata = pageTitle("login");

export default function LoginPage() {
  return <AuthPage mode="login" />;
}
