import { AuthPage } from "@/components/auth/auth-page";
import { pageTitle } from "@/i18n/server";

export const generateMetadata = pageTitle("resetPassword");

export default function ResetPasswordPage() {
  return <AuthPage mode="resetPassword" />;
}
