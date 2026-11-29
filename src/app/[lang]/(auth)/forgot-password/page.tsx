import { AuthPage } from "@/components/auth/auth-page";
import { pageTitle } from "@/i18n/server";

export const generateMetadata = pageTitle("forgotPassword");

export default function ForgotPasswordPage() {
  return <AuthPage mode="forgotPassword" />;
}
