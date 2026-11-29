import "server-only";
import { DEFAULT_LOCALE } from "@/i18n/config";
import { splitLocale } from "@/i18n/paths";
import { i18nFor } from "@/i18n/server";
import { renderEmail } from "./layout";
import { sendEmail } from "./send";

/** How long a reset link works, in seconds. The email says so. */
export const RESET_LINK_TTL = 60 * 60;

/**
 * The reset link Better Auth builds goes through its own endpoint, which checks the token
 * and redirects to our page (`callbackURL`). That page path carries the language the
 * customer asked in ("/ar/reset-password"), so the email speaks it too.
 */
function linkLocale(url: string) {
  const callback = new URL(url).searchParams.get("callbackURL") ?? "";
  return splitLocale(callback).locale ?? DEFAULT_LOCALE;
}

export async function sendPasswordResetEmail({ user, url }: { user: { name: string; email: string }; url: string }) {
  const i18n = i18nFor(linkLocale(url));
  const { t } = i18n;
  await sendEmail({
    to: user.email,
    ...renderEmail(
      {
        subject: t("auth.resetEmail.subject"),
        heading: t("auth.resetEmail.greeting", { name: user.name }),
        paragraphs: [t("auth.resetEmail.intro")],
        action: { label: t("auth.resetEmail.action"), url },
        footnotes: [t("auth.resetEmail.expiry", { minutes: RESET_LINK_TTL / 60 }), t("auth.resetEmail.ignore")],
      },
      i18n,
    ),
  });
}
