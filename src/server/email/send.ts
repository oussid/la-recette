import "server-only";
import { emailFrom, env } from "@/env";

export type Email = { to: string; subject: string; html: string; text: string };

/**
 * Sends through Resend's HTTP API. Without a key, development prints the email (links
 * included) so the flows can be tried locally; production only logs that nothing was sent.
 */
export async function sendEmail(email: Email): Promise<void> {
  if (!env.RESEND_API_KEY) {
    if (env.NODE_ENV === "production") console.error(`[email] RESEND_API_KEY is not set: "${email.subject}" was not sent`);
    else console.info(`[email] RESEND_API_KEY is not set; would send to ${email.to}:\n${email.subject}\n\n${email.text}`);
    return;
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: emailFrom, ...email }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Resend answered ${response.status}: ${await response.text()}`);
}
