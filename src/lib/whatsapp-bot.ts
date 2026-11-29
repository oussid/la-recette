import { z } from "zod";
import { ORDER_STATUSES, type Fulfilment, type OrderStatus } from "@/lib/order-status";

/**
 * Pure helpers for the WhatsApp bot (Meta Cloud API): button payloads, the 24-hour window,
 * template parameters and webhook parsing. Sending lives in `server/whatsapp`.
 */

/** Reply-button titles, max 20 characters (WhatsApp's limit). */
export const BOT_BUTTON_LABELS: Record<OrderStatus, string> = {
  PENDING: "En attente",
  CONFIRMED: "Confirmer",
  PREPARING: "En préparation",
  READY: "Prête",
  OUT_FOR_DELIVERY: "En livraison",
  COMPLETED: "Terminer",
  CANCELLED: "Annuler",
};

/**
 * Approved message templates, used when the 24-hour window is closed. Only staff ever get one:
 * customers are only written to inside the window their own message opened. See README.
 */
export const TEMPLATES = {
  /** To staff. Body: {{1}} number, {{2}} summary, {{3}} total. Quick replies: Confirmer, Annuler. */
  newOrder: "nouvelle_commande",
} as const;
export const TEMPLATE_LANGUAGE = "fr";
/** The quick replies of the new-order template, in order. */
export const NEW_ORDER_TEMPLATE_BUTTONS = ["CONFIRMED", "CANCELLED"] as const satisfies readonly OrderStatus[];

// --- Button payloads: "st:<orderId>:<STATUS>", "ok:…" once a cancel is confirmed ----------

const PAYLOAD = /^(st|ok):([0-9a-f-]{36}):([A-Z_]+)$/;

/** Payload of a status button. `confirmed` marks the "Oui, annuler" answer, which skips the question. */
export const statusPayload = (orderId: string, status: OrderStatus, confirmed = false) =>
  `${confirmed ? "ok" : "st"}:${orderId}:${status}`;

/** The "Non" answer to "Annuler la commande ?": nothing to do. */
export const KEEP_PAYLOAD = "keep";

export function parseStatusPayload(payload: string): { orderId: string; status: OrderStatus; confirmed: boolean } | null {
  const m = PAYLOAD.exec(payload);
  if (!m || !z.uuid().safeParse(m[2]).success) return null;
  const status = ORDER_STATUSES.find((s) => s === m[3]);
  return status ? { orderId: m[2], status, confirmed: m[1] === "ok" } : null;
}

// --- 24-hour customer service window ------------------------------------------------------

const WINDOW_MS = 24 * 60 * 60_000;
/** Treat the window as closed a little early, so a message never lands just after it shuts. */
const WINDOW_MARGIN_MS = 10 * 60_000;

/** Free-form (non-template) messages may only be sent while the window opened by the user's last message is open. */
export const windowOpen = (lastInboundAt: Date | null | undefined, now = Date.now()) =>
  !!lastInboundAt && now - lastInboundAt.getTime() < WINDOW_MS - WINDOW_MARGIN_MS;

// --- Following an order on WhatsApp ------------------------------------------------------

/** Letters and digits that can't be mistaken for one another (no 0/O, 1/I/L). */
export const FOLLOW_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const FOLLOW_CODE_LENGTH = 6;

/** The message the "Suivre sur WhatsApp" button types for the customer. */
export const followMessage = (number: number, code: string) => `Bonjour, je veux suivre ma commande n°${number} (code ${code})`;

/** Reads the order number and code back from that message, even lightly edited. */
export function parseFollowMessage(text: string): { number: number; code: string } | null {
  const number = /n[°o]?\s*(\d{3,9})/i.exec(text)?.[1];
  const code = /code\s*:?\s*([a-z0-9]{6})\b/i.exec(text)?.[1];
  return number && code ? { number: Number(number), code: code.toUpperCase() } : null;
}

/** "STOP", "stop", "Arrêt"…: the customer no longer wants updates. */
export const isStopMessage = (text: string) => /^\s*(stop|arr[eê]t|arreter|arrêter)\s*[.!]*\s*$/i.test(text);

// --- Customer updates ---------------------------------------------------------------------

/**
 * The status changes worth a WhatsApp message to the customer. Each one is billed by Meta, so
 * PREPARING (right after the confirmation) and COMPLETED (they are holding the food) are left
 * to the web tracker, as is READY for a delivery (it is still waiting for its rider).
 */
export function notifiesCustomer(status: OrderStatus, fulfilment: Fulfilment): boolean {
  if (status === "READY") return fulfilment === "pickup";
  return status === "CONFIRMED" || status === "OUT_FOR_DELIVERY" || status === "CANCELLED";
}

/**
 * Template parameter text: Meta rejects newlines, tabs and runs of 4+ spaces, and caps the
 * length, so it is flattened and trimmed.
 */
export function templateText(value: string, max = 200): string {
  const flat = value.replace(/\s+/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat || "-";
}

/** Cuts a message body to `max` characters (1024 for interactive bodies). */
export function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

// --- Webhook payloads ---------------------------------------------------------------------

const inboundMessage = z.object({
  id: z.string(),
  /** The sender's phone. Omitted when they use a WhatsApp username and the number is unknown to us. */
  from: z.string().optional(),
  /** Business-scoped user id ("MA.1483…"): always there, stable while the user keeps their number. */
  from_user_id: z.string().optional(),
  type: z.string(),
  text: z.object({ body: z.string() }).optional(),
  /** Tap on a reply button of an interactive message. */
  interactive: z.object({ button_reply: z.object({ id: z.string() }).optional() }).optional(),
  /** Tap on a quick-reply button of a template. */
  button: z.object({ payload: z.string().optional() }).optional(),
});

const statusUpdate = z.object({
  id: z.string(),
  status: z.string(),
  recipient_id: z.string().optional(),
  errors: z.array(z.object({ code: z.number(), title: z.string().optional() })).optional(),
});

const webhookPayload = z.object({
  object: z.string(),
  entry: z.array(
    z.object({
      changes: z.array(
        z.object({
          field: z.string(),
          value: z.object({
            messages: z.array(inboundMessage).optional(),
            statuses: z.array(statusUpdate).optional(),
          }),
        }),
      ),
    }),
  ),
});

export type InboundEvent =
  | { kind: "message"; id: string; from: string | null; userId: string | null; payload: string | null; text: string | null }
  | { kind: "failed"; to: string | null; code: number | null; title: string | null };

/** Business-scoped user ids look like "MA.1483315013940656"; phones are bare digits. */
export const isUserId = (recipient: string) => /^[A-Z]{2}\./.test(recipient);

/** Meta's error code for a number that can't receive WhatsApp messages. */
export const UNDELIVERABLE_CODE = 131026;

/** Flattens a webhook call into the events the bot acts on. Unknown shapes yield nothing. */
export function parseWebhook(body: unknown): InboundEvent[] {
  const parsed = webhookPayload.safeParse(body);
  if (!parsed.success || parsed.data.object !== "whatsapp_business_account") return [];
  const events: InboundEvent[] = [];
  for (const entry of parsed.data.entry) {
    for (const change of entry.changes) {
      if (change.field !== "messages") continue;
      for (const m of change.value.messages ?? []) {
        if (!m.from && !m.from_user_id) continue;
        const payload = m.interactive?.button_reply?.id ?? m.button?.payload ?? null;
        events.push({ kind: "message", id: m.id, from: m.from ?? null, userId: m.from_user_id ?? null, payload, text: m.text?.body ?? null });
      }
      for (const s of change.value.statuses ?? []) {
        if (s.status !== "failed") continue;
        const error = s.errors?.[0];
        events.push({ kind: "failed", to: s.recipient_id ?? null, code: error?.code ?? null, title: error?.title ?? null });
      }
    }
  }
  return events;
}
