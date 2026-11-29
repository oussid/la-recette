import "server-only";
import type { WhatsappBotConfig } from "@/env";
import { STATUS_LABELS } from "@/lib/order-status";
import {
  isStopMessage,
  KEEP_PAYLOAD,
  parseFollowMessage,
  parseStatusPayload,
  statusPayload,
  UNDELIVERABLE_CODE,
  type InboundEvent,
} from "@/lib/whatsapp-bot";
import { ActionError } from "@/server/actions/define-action";
import { db } from "@/server/db";
import { whatsappInbound } from "@/server/db/schema";
import { sendMessage } from "@/server/whatsapp/client";
import {
  followOrder,
  getOrderForBot,
  listActiveOrdersForBot,
  touchFollowedOrders,
  unfollowOrders,
  updateOrderStatus,
  type Chat,
} from "./orders";
import { customerStatusText, markUndeliverable, replyToOwner, touchInbound } from "./whatsapp-notify";

type Message = Extract<InboundEvent, { kind: "message" }>;

/** Handles one verified webhook call. Each event is isolated: one failing doesn't drop the rest. */
export async function handleWebhookEvents(cfg: WhatsappBotConfig, events: InboundEvent[]) {
  for (const event of events) {
    try {
      if (event.kind === "failed") await onFailed(event);
      else await onMessage(cfg, event);
    } catch (error) {
      console.error("[whatsapp] webhook event", event.kind, error);
    }
  }
}

async function onFailed(e: Extract<InboundEvent, { kind: "failed" }>) {
  console.warn(`[whatsapp] delivery to ${e.to ?? "?"} failed: ${e.code} ${e.title ?? ""}`);
  // Not on WhatsApp: the customer follows the order on the web tracker instead.
  if (e.code === UNDELIVERABLE_CODE && e.to) await markUndeliverable(e.to);
}

async function onMessage(cfg: WhatsappBotConfig, m: Message) {
  // Meta retries deliveries: handle each message once, so a tap never applies twice.
  const fresh = await db.insert(whatsappInbound).values({ messageId: m.id }).onConflictDoNothing().returning();
  if (!fresh.length) return;
  const phone = await touchInbound(m.from, m.userId);
  // The sender is trustworthy: the call's signature was checked. Only staff numbers may move orders.
  // Replies go to the phone, or to the user id when the phone is unknown (WhatsApp usernames).
  const sender = { ...m, from: (phone ?? m.userId) as string };
  if (phone && cfg.owners.includes(phone)) await onOwnerMessage(cfg, sender);
  else await onCustomerMessage(cfg, m.text ?? "", { to: sender.from, phone, userId: m.userId });
}

async function onOwnerMessage(cfg: WhatsappBotConfig, m: Message & { from: string }) {
  if (m.payload === KEEP_PAYLOAD) {
    await sendMessage(cfg, m.from, { type: "text", body: "D'accord, la commande est conservée." });
    return;
  }
  const tap = m.payload ? parseStatusPayload(m.payload) : null;
  if (!tap) return sendActiveOrders(cfg, m.from);

  const current = await getOrderForBot(tap.orderId);
  if (!current) return replyToOwner(cfg, m.from, "Commande introuvable.", null);

  // Cancelling is the one move that can't be undone: ask first, as the dashboard does.
  if (tap.status === "CANCELLED" && !tap.confirmed && current.status !== "CANCELLED") {
    await sendMessage(cfg, m.from, {
      type: "buttons",
      body: `Annuler la commande n°${current.number} (${current.customerName}) ?`,
      buttons: [
        { id: statusPayload(current.id, "CANCELLED", true), title: "Oui, annuler" },
        { id: KEEP_PAYLOAD, title: "Non, garder" },
      ],
    });
    return;
  }

  try {
    const updated = await updateOrderStatus(current.id, tap.status);
    const icon = updated.status === "CANCELLED" ? "❌" : "✅";
    await replyToOwner(cfg, m.from, `${icon} Commande n°${updated.number} : ${STATUS_LABELS[updated.status].toLowerCase()}`, updated);
  } catch (error) {
    if (!(error instanceof ActionError)) throw error;
    // An old button, or someone moved the order on from the dashboard: show where it stands.
    const now = (await getOrderForBot(current.id)) ?? current;
    await replyToOwner(cfg, m.from, `La commande n°${now.number} est déjà « ${STATUS_LABELS[now.status]} ».`, now);
  }
}

/** Staff wrote something else: list what is waiting, which also keeps their window open. */
async function sendActiveOrders(cfg: WhatsappBotConfig, to: string) {
  const orders = await listActiveOrdersForBot();
  const lines = orders.map((o) => `• n°${o.number} ${o.customerName} : ${STATUS_LABELS[o.status].toLowerCase()}`);
  const body = orders.length ? `*Commandes en cours*\n${lines.join("\n")}` : "Aucune commande en cours.";
  await sendMessage(cfg, to, { type: "text", body: `${body}\n\n${cfg.siteUrl}/admin/orders` });
}

const STOP_HINT = "Répondez STOP pour ne plus recevoir ces messages.";

/**
 * A customer wrote to the bot. Every reply here is inside the window their message just opened.
 * - The "Suivre sur WhatsApp" message: link this chat to the order, send where it stands.
 * - STOP: no more updates.
 * - Anything else: where their followed order stands, or how to order.
 */
async function onCustomerMessage(cfg: WhatsappBotConfig, text: string, chat: Chat) {
  const reply = (body: string) => sendMessage(cfg, chat.to, { type: "text", body });

  if (isStopMessage(text)) {
    const n = await unfollowOrders(chat);
    return reply(n ? "C'est noté, vous ne recevrez plus de messages de suivi." : `Aucun suivi en cours. Pour commander : ${cfg.siteUrl}`);
  }

  const follow = parseFollowMessage(text);
  if (follow) {
    const o = await followOrder(chat, follow.number, follow.code);
    if (!o) return reply("Nous n'avons pas trouvé cette commande. Utilisez le bouton « Suivre sur WhatsApp » de votre page de suivi.");
    return reply(`✅ C'est noté ! Vous recevrez ici le suivi de votre commande.\n\n${customerStatusText(cfg, o)}\n\n${STOP_HINT}`);
  }

  // Reopens the window of the orders this chat follows, so updates keep coming.
  const [latest] = (await touchFollowedOrders(chat)).sort((a, b) => b.number - a.number);
  await reply(
    latest
      ? `${customerStatusText(cfg, latest)}\n\nPour toute question, appelez le restaurant.`
      : `Bonjour ! Ce numéro envoie le suivi des commandes passées sur ${cfg.siteUrl}`,
  );
}
