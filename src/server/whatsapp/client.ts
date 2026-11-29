import "server-only";
import type { WhatsappBotConfig } from "@/env";
import { clip, isUserId, TEMPLATE_LANGUAGE } from "@/lib/whatsapp-bot";

/** A reply button: `id` comes back in the webhook when tapped; `title` is at most 20 characters. */
export type ReplyButton = { id: string; title: string };

type TemplateComponent =
  | { type: "body"; parameters: { type: "text"; text: string }[] }
  | { type: "button"; sub_type: "quick_reply"; index: string; parameters: { type: "payload"; payload: string }[] }
  | { type: "button"; sub_type: "url"; index: string; parameters: { type: "text"; text: string }[] };

export type OutboundMessage =
  | { type: "text"; body: string }
  | { type: "buttons"; body: string; buttons: ReplyButton[] }
  | { type: "template"; name: string; components: TemplateComponent[] };

/** A refusal from the Cloud API, with Meta's error code (e.g. 131047: the 24-hour window is closed). */
export class WhatsappApiError extends Error {
  constructor(
    message: string,
    readonly code: number | null,
  ) {
    super(message);
  }
}

/** Meta's code for a free-form message sent outside the 24-hour window. */
export const WINDOW_CLOSED_CODE = 131047;

/** `to`: a phone (international digits) or, when the phone is unknown, a business-scoped user id. */
function toGraph(to: string, m: OutboundMessage) {
  const base = { messaging_product: "whatsapp", recipient_type: "individual", ...(isUserId(to) ? { recipient: to } : { to }) };
  switch (m.type) {
    case "text":
      return { ...base, type: "text", text: { body: clip(m.body, 4096), preview_url: false } };
    case "buttons":
      return {
        ...base,
        type: "interactive",
        interactive: {
          type: "button",
          body: { text: clip(m.body, 1024) },
          // WhatsApp allows three reply buttons per message.
          action: { buttons: m.buttons.slice(0, 3).map((b) => ({ type: "reply", reply: { id: b.id, title: clip(b.title, 20) } })) },
        },
      };
    case "template":
      return { ...base, type: "template", template: { name: m.name, language: { code: TEMPLATE_LANGUAGE }, components: m.components } };
  }
}

/** Sends one message through the Cloud API; returns its id (wamid). Throws WhatsappApiError when Meta refuses it. */
export async function sendMessage(cfg: WhatsappBotConfig, to: string, message: OutboundMessage): Promise<string> {
  const res = await fetch(`https://graph.facebook.com/${cfg.apiVersion}/${cfg.phoneNumberId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${cfg.accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify(toGraph(to, message)),
    signal: AbortSignal.timeout(10_000),
  });
  const json = (await res.json().catch(() => null)) as {
    messages?: { id: string }[];
    error?: { message?: string; code?: number; error_data?: { details?: string } };
  } | null;
  if (!res.ok || !json?.messages?.[0]) {
    const e = json?.error;
    throw new WhatsappApiError(`${e?.message ?? `HTTP ${res.status}`}${e?.error_data?.details ? ` — ${e.error_data.details}` : ""}`, e?.code ?? null);
  }
  return json.messages[0].id;
}
