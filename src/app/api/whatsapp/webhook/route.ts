import { after, connection } from "next/server";
import { whatsappBot } from "@/env";
import { parseWebhook } from "@/lib/whatsapp-bot";
import { handleWebhookEvents } from "@/server/services/whatsapp-webhook";
import { verifySignature } from "@/server/whatsapp/signature";

/**
 * Meta's webhook for the WhatsApp number.
 * GET: the one-time check when the callback URL is saved in the Meta dashboard.
 * POST: incoming messages (button taps included) and delivery statuses, signed with the app secret.
 */
export async function GET(request: Request) {
  await connection();
  const params = new URL(request.url).searchParams;
  if (!whatsappBot) return new Response("Not found", { status: 404 });
  if (params.get("hub.mode") !== "subscribe" || params.get("hub.verify_token") !== whatsappBot.verifyToken) {
    return new Response("Forbidden", { status: 403 });
  }
  return new Response(params.get("hub.challenge") ?? "", { status: 200, headers: { "Content-Type": "text/plain" } });
}

export async function POST(request: Request) {
  const cfg = whatsappBot;
  if (!cfg) return new Response("Not found", { status: 404 });
  // The signature covers the exact bytes, so read the raw body before parsing it.
  const raw = await request.text();
  if (!verifySignature(raw, request.headers.get("x-hub-signature-256"), cfg.appSecret)) {
    return new Response("Invalid signature", { status: 401 });
  }
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  // Answer at once (Meta retries slow or failed calls), then handle the events.
  const events = parseWebhook(body);
  if (events.length) after(() => handleWebhookEvents(cfg, events));
  return new Response("OK", { status: 200 });
}
