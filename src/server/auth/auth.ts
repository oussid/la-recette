import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { env } from "@/env";
import { PASSWORD_LENGTH } from "@/lib/password";
import { db } from "@/server/db";
import { RESET_LINK_TTL, sendPasswordResetEmail } from "@/server/email/password-reset";
import * as schema from "@/server/db/schema";

export const auth = betterAuth({
  appName: "La Recette",
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.BETTER_AUTH_URL],
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: PASSWORD_LENGTH.min,
    maxPasswordLength: PASSWORD_LENGTH.max,
    autoSignIn: true,
    resetPasswordTokenExpiresIn: RESET_LINK_TTL,
    // A reset means the password may have leaked: sign every device out.
    revokeSessionsOnPasswordReset: true,
    // Not awaited: the answer must take as long whether the account exists or not (no email enumeration).
    sendResetPassword: async ({ user, url }) => {
      sendPasswordResetEmail({ user, url }).catch((error) => console.error("[auth] password reset email failed", error));
    },
  },
  user: {
    additionalFields: {
      // input:false → can never be set through sign-up / update-user endpoints.
      role: { type: "string", required: false, defaultValue: "customer", input: false },
      phone: { type: "string", required: false, input: false },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
    // No cookie cache: every check hits the DB so role changes / revocations apply immediately.
    cookieCache: { enabled: false },
  },
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 600, max: 5 },
      "/request-password-reset": { window: 600, max: 3 },
      "/reset-password": { window: 600, max: 10 },
      "/change-password": { window: 60, max: 5 },
    },
  },
  advanced: {
    useSecureCookies: env.NODE_ENV === "production",
  },
  plugins: [nextCookies()],
});
