import "server-only";
import { eq, sql } from "drizzle-orm";
import { after } from "next/server";
import { whatsappBot, type WhatsappBotConfig } from "@/env";
import { formatMAD } from "@/lib/money";
import { FULFILMENT_LABELS, nextStatuses, STATUS_LABELS, statusCopy, type Fulfilment, type OrderStatus } from "@/lib/order-status";
import {
  BOT_BUTTON_LABELS,
  NEW_ORDER_TEMPLATE_BUTTONS,
  notifiesCustomer,
  statusPayload,
  TEMPLATES,
  templateText,
  windowOpen,
} from "@/lib/whatsapp-bot";
import { db } from "@/server/db";
import { whatsappContact } from "@/server/db/schema";
import { sendMessage, WhatsappApiError, WINDOW_CLOSED_CODE, type OutboundMessage, type ReplyButton } from "@/server/whatsapp/client";

/**
 * Runs `job` once the response is sent, when the bot is configured. Failures are only logged:
 * WhatsApp is a side channel, the order and the web tracker never depend on it.
 */
export function inBackground(label: string, job: (cfg: WhatsappBotConfig) => Promise<void>) {
  const cfg = whatsappBot;
  if (!cfg) return;
  after(async () => {
    try {
      await job(cfg);
    } catch (error) {
      console.error(`[whatsapp] ${label}`, error);
    }
  });
}

// --- Contacts: the 24-hour window and bouncing numbers ------------------------------------

/**
 * A message came in: (re)opens the sender's 24-hour window and proves they are on WhatsApp.
 * Links their user id to their phone when both are known; when only the user id came, finds
 * the phone through that link. Returns the sender's phone, or null if it is unknown.
 */
export async function touchInbound(phone: string | null, userId: string | null): Promise<string | null> {
  const now = new Date();
  if (phone) {
    await db
      .insert(whatsappContact)
      .values({ phone, userId, lastInboundAt: now })
      .onConflictDoUpdate({
        target: whatsappContact.phone,
        set: { lastInboundAt: now, undeliverableAt: null, ...(userId && { userId }) },
      });
    return phone;
  }
  if (!userId) return null;
  const [known] = await db
    .update(whatsappContact)
    .set({ lastInboundAt: now, undeliverableAt: null })
    .where(eq(whatsappContact.userId, userId))
    .returning({ phone: whatsappContact.phone });
  return known?.phone ?? null;
}

/** Meta reported that `phone` can't receive WhatsApp messages: stop writing to it. */
export async function markUndeliverable(phone: string) {
  await db
    .insert(whatsappContact)
    .values({ phone, undeliverableAt: new Date() })
    .onConflictDoUpdate({ target: whatsappContact.phone, set: { undeliverableAt: sql`now()` } });
}

const getContact = (phone: string) => db.query.whatsappContact.findFirst({ where: eq(whatsappContact.phone, phone) });

/**
 * Sends the free-form messages while the window is open (cheaper, and they can carry the whole
 * order), the approved template otherwise. If Meta says the window has in fact closed, falls
 * back to the template. Returns false when nothing could be sent.
 */
async function deliver(cfg: WhatsappBotConfig, to: string, free: OutboundMessage[], template: OutboundMessage | null) {
  const contact = await getContact(to);
  if (contact?.undeliverableAt) return false;
  if (windowOpen(contact?.lastInboundAt)) {
    try {
      for (const m of free) await sendMessage(cfg, to, m);
      return true;
    } catch (error) {
      if (!(error instanceof WhatsappApiError && error.code === WINDOW_CLOSED_CODE)) throw error;
    }
  }
  if (!template) return false;
  await sendMessage(cfg, to, template);
  return true;
}

/** Sends to every staff number; one failing doesn't stop the others. */
async function toOwners(cfg: WhatsappBotConfig, label: string, send: (owner: string) => Promise<unknown>) {
  const results = await Promise.allSettled(cfg.owners.map(send));
  results.forEach((r, i) => r.status === "rejected" && console.error(`[whatsapp] ${label} → ${cfg.owners[i]}`, r.reason));
}

// --- Staff --------------------------------------------------------------------------------

type BotOrder = { id: string; number: number; status: OrderStatus; fulfilment: Fulfilment };

/** One button per move open to the order (at most three: WhatsApp's limit, and never more here). */
export const orderButtons = (o: BotOrder): ReplyButton[] =>
  nextStatuses(o.status, o.fulfilment).map((s) => ({ id: statusPayload(o.id, s), title: BOT_BUTTON_LABELS[s] }));

const adminLink = (cfg: WhatsappBotConfig, id: string) => `${cfg.siteUrl}/admin/orders/${id}`;

export type NewOrderAlert = BotOrder & { customerName: string; total: number; message: string };

/**
 * A new order: the full order (with its status buttons when `ownerButtons` is on), or the
 * template when a staff member's window is closed.
 */
export function alertNewOrder(o: NewOrderAlert) {
  inBackground(`new order n°${o.number}`, (cfg) =>
    toOwners(cfg, `new order n°${o.number}`, (owner) => {
      const body = `${o.message}\n\n${adminLink(cfg, o.id)}`;
      const buttons = orderButtons(o);
      const free: OutboundMessage[] = !cfg.ownerButtons
        ? [{ type: "text", body }]
        : body.length <= 1024
          ? [{ type: "buttons", body, buttons }]
          : [{ type: "text", body }, { type: "buttons", body: `Commande n°${o.number} : que voulez-vous faire ?`, buttons }];
      const template: OutboundMessage = {
        type: "template",
        name: TEMPLATES.newOrder,
        components: [
          {
            type: "body",
            parameters: [
              String(o.number),
              templateText(`${FULFILMENT_LABELS[o.fulfilment]} pour ${o.customerName}`, 80),
              formatMAD(o.total),
            ].map((text) => ({ type: "text" as const, text })),
          },
          ...NEW_ORDER_TEMPLATE_BUTTONS.map((s, i) => ({
            type: "button" as const,
            sub_type: "quick_reply" as const,
            index: String(i),
            parameters: [{ type: "payload" as const, payload: statusPayload(o.id, s) }],
          })),
        ],
      };
      return deliver(cfg, owner, free, template);
    }),
  );
}

/** The customer cancelled from their tracker: tell staff whose window is open (the dashboard shows it anyway). */
export function alertCustomerCancelled(o: { id: string; number: number }) {
  inBackground(`customer cancel n°${o.number}`, (cfg) =>
    toOwners(cfg, `customer cancel n°${o.number}`, (owner) =>
      deliver(cfg, owner, [{ type: "text", body: `❌ Le client a annulé la commande n°${o.number}.\n${adminLink(cfg, o.id)}` }], null),
    ),
  );
}

/** Reply to a staff member, inside the window their tap just opened: `text`, then the next moves as buttons. */
export async function replyToOwner(cfg: WhatsappBotConfig, to: string, text: string, o: BotOrder | null) {
  const buttons = o ? orderButtons(o) : [];
  await sendMessage(cfg, to, buttons.length ? { type: "buttons", body: text, buttons } : { type: "text", body: text });
}

// --- Customers ----------------------------------------------------------------------------

export type CustomerUpdate = BotOrder & {
  whatsappTo: string | null;
  whatsappLastInboundAt: Date | null;
  trackingToken: string | null;
};

export const trackingLink = (cfg: WhatsappBotConfig, token: string) => `${cfg.siteUrl}/suivi/${token}`;

/** A status line for the customer: "*Commande n°1042 : confirmée*", what it means, and the tracking link. */
export function customerStatusText(cfg: WhatsappBotConfig, o: BotOrder & { trackingToken: string | null }) {
  const [, text] = statusCopy(o.status, o.fulfilment, true);
  const link = o.trackingToken ? `\n\nSuivi : ${trackingLink(cfg, o.trackingToken)}` : "";
  return `*Commande n°${o.number} : ${STATUS_LABELS[o.status].toLowerCase()}*\n${text}${link}`;
}

/**
 * Tells a customer who follows the order on WhatsApp that it moved on. Only inside the 24-hour
 * window their own message opened: no templates, so nothing they didn't ask for and no
 * per-template cost. Past that, the web tracker has it.
 */
export function updateCustomer(o: CustomerUpdate) {
  const to = o.whatsappTo;
  if (!to || !notifiesCustomer(o.status, o.fulfilment) || !windowOpen(o.whatsappLastInboundAt)) return;
  inBackground(`status n°${o.number} → customer`, async (cfg) => {
    try {
      await sendMessage(cfg, to, { type: "text", body: customerStatusText(cfg, o) });
    } catch (error) {
      // Our clock and Meta's can disagree near the 24-hour mark: nothing more to do then.
      if (!(error instanceof WhatsappApiError && error.code === WINDOW_CLOSED_CODE)) throw error;
    }
  });
}
