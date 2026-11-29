import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifySignature } from "../../server/whatsapp/signature";
import { formatPhone, isPhone, normalizePhone } from "../phone";
import {
  BOT_BUTTON_LABELS,
  FOLLOW_CODE_ALPHABET,
  followMessage,
  isStopMessage,
  isUserId,
  notifiesCustomer,
  parseFollowMessage,
  parseStatusPayload,
  parseWebhook,
  statusPayload,
  templateText,
  windowOpen,
} from "../whatsapp-bot";
import { orderInput } from "../validators/cart";

const ID = "6f1c1d2e-3b4a-4c5d-8e9f-0a1b2c3d4e5f";

describe("phone numbers", () => {
  it("turns Moroccan and international numbers into WhatsApp digits", () => {
    expect(normalizePhone("06 12 34 56 78")).toBe("212612345678");
    expect(normalizePhone("+212 6-12-34-56-78")).toBe("212612345678");
    expect(normalizePhone("00212612345678")).toBe("212612345678");
    expect(normalizePhone("+33 6 12 34 56 78")).toBe("33612345678");
  });

  it("rejects what can't be a number", () => {
    expect(isPhone(normalizePhone("0612"))).toBe(false);
    expect(isPhone(normalizePhone("abc"))).toBe(false);
  });

  it("formats Moroccan numbers for reading", () => {
    expect(formatPhone("212612345678")).toBe("+212 6 12 34 56 78");
    expect(formatPhone("33612345678")).toBe("+33612345678");
  });
});

describe("checkout input", () => {
  const base = { fulfilment: "pickup", customerName: "Sara", lines: [{ type: "product", productId: ID, quantity: 1 }] } as const;

  it("normalises the phone", () => {
    expect(orderInput.parse({ ...base, phone: "06 12 34 56 78" }).phone).toBe("212612345678");
  });

  it("leaves it out for the wa.me flow", () => {
    expect(orderInput.parse(base).phone).toBeNull();
  });

  it("refuses a malformed number", () => {
    expect(orderInput.safeParse({ ...base, phone: "12" }).success).toBe(false);
  });
});

describe("button payloads", () => {
  it("round-trips status buttons and confirmed cancels", () => {
    expect(parseStatusPayload(statusPayload(ID, "PREPARING"))).toEqual({ orderId: ID, status: "PREPARING", confirmed: false });
    expect(parseStatusPayload(statusPayload(ID, "CANCELLED", true))).toEqual({ orderId: ID, status: "CANCELLED", confirmed: true });
  });

  it("ignores anything else", () => {
    expect(parseStatusPayload(`st:${ID}:EATEN`)).toBeNull();
    expect(parseStatusPayload("st:not-an-id:CONFIRMED")).toBeNull();
    expect(parseStatusPayload("keep")).toBeNull();
  });

  it("keeps every button title within WhatsApp's 20 characters", () => {
    for (const label of Object.values(BOT_BUTTON_LABELS)) expect(label.length).toBeLessThanOrEqual(20);
  });
});

describe("following an order on WhatsApp", () => {
  it("reads back the message the button types", () => {
    expect(parseFollowMessage(followMessage(1042, "K7P2Q9"))).toEqual({ number: 1042, code: "K7P2Q9" });
  });

  it("tolerates light edits", () => {
    expect(parseFollowMessage("suivi n° 1042 code: k7p2q9 merci")).toEqual({ number: 1042, code: "K7P2Q9" });
  });

  it("needs both the number and the code", () => {
    expect(parseFollowMessage("Bonjour, où en est ma commande n°1042 ?")).toBeNull();
    expect(parseFollowMessage("code K7P2Q9")).toBeNull();
  });

  it("uses only unambiguous characters in codes", () => {
    expect(FOLLOW_CODE_ALPHABET).not.toMatch(/[01ILO]/);
  });

  it("recognises STOP", () => {
    for (const t of ["STOP", "stop", " Stop. ", "Arrêt", "arret"]) expect(isStopMessage(t)).toBe(true);
    for (const t of ["stop les oignons svp", "Bonjour"]) expect(isStopMessage(t)).toBe(false);
  });
});

describe("24-hour window", () => {
  const now = Date.parse("2026-11-28T12:00:00Z");
  const hoursAgo = (h: number) => new Date(now - h * 3_600_000);

  it("is open shortly after the user wrote, closed a bit before 24 h", () => {
    expect(windowOpen(hoursAgo(1), now)).toBe(true);
    expect(windowOpen(hoursAgo(23.95), now)).toBe(false);
    expect(windowOpen(hoursAgo(30), now)).toBe(false);
    expect(windowOpen(null, now)).toBe(false);
  });
});

describe("customer updates", () => {
  it("only messages the steps that matter", () => {
    expect(notifiesCustomer("CONFIRMED", "delivery")).toBe(true);
    expect(notifiesCustomer("PREPARING", "delivery")).toBe(false);
    expect(notifiesCustomer("READY", "pickup")).toBe(true);
    expect(notifiesCustomer("READY", "delivery")).toBe(false);
    expect(notifiesCustomer("OUT_FOR_DELIVERY", "delivery")).toBe(true);
    expect(notifiesCustomer("CANCELLED", "pickup")).toBe(true);
    expect(notifiesCustomer("COMPLETED", "pickup")).toBe(false);
  });

  it("flattens template parameters", () => {
    expect(templateText("Rue 5,\n  appt    3")).toBe("Rue 5, appt 3");
    expect(templateText("x".repeat(10), 5)).toBe("xxxx…");
    expect(templateText("   ")).toBe("-");
  });
});

describe("webhook", () => {
  const value = (v: object) => ({ object: "whatsapp_business_account", entry: [{ id: "1", changes: [{ field: "messages", value: v }] }] });

  it("reads reply-button and template quick-reply taps", () => {
    const events = parseWebhook(
      value({
        messages: [
          { id: "wamid.1", from: "212600000001", type: "interactive", interactive: { type: "button_reply", button_reply: { id: "st:x:CONFIRMED", title: "Confirmer" } } },
          { id: "wamid.2", from: "212600000001", type: "button", button: { payload: "st:y:CANCELLED", text: "Annuler" } },
          { id: "wamid.3", from: "212600000002", type: "text", text: { body: "Bonjour" } },
        ],
      }),
    );
    expect(events).toEqual([
      { kind: "message", id: "wamid.1", from: "212600000001", userId: null, payload: "st:x:CONFIRMED", text: null },
      { kind: "message", id: "wamid.2", from: "212600000001", userId: null, payload: "st:y:CANCELLED", text: null },
      { kind: "message", id: "wamid.3", from: "212600000002", userId: null, payload: null, text: "Bonjour" },
    ]);
  });

  it("reads senders with a WhatsApp username, who come without a phone", () => {
    const events = parseWebhook(
      value({
        messages: [
          { from_user_id: "MA.1483315013940656", id: "wamid.4", type: "text", text: { body: "Hi" } },
          { id: "wamid.5", type: "text", text: { body: "nobody" } },
        ],
      }),
    );
    expect(events).toEqual([{ kind: "message", id: "wamid.4", from: null, userId: "MA.1483315013940656", payload: null, text: "Hi" }]);
    expect(isUserId("MA.1483315013940656")).toBe(true);
    expect(isUserId("212600000001")).toBe(false);
  });

  it("keeps failed deliveries only", () => {
    const events = parseWebhook(
      value({
        statuses: [
          { id: "a", status: "delivered", recipient_id: "212600000003" },
          { id: "b", status: "failed", recipient_id: "212600000004", errors: [{ code: 131026, title: "Message undeliverable" }] },
        ],
      }),
    );
    expect(events).toEqual([{ kind: "failed", to: "212600000004", code: 131026, title: "Message undeliverable" }]);
  });

  it("ignores unrelated payloads", () => {
    expect(parseWebhook({ object: "page", entry: [] })).toEqual([]);
    expect(parseWebhook("nope")).toEqual([]);
  });

  it("only trusts calls signed with the app secret", () => {
    const body = JSON.stringify(value({}));
    const sig = `sha256=${createHmac("sha256", "s3cret").update(body).digest("hex")}`;
    expect(verifySignature(body, sig, "s3cret")).toBe(true);
    expect(verifySignature(body, sig, "other")).toBe(false);
    expect(verifySignature(`${body} `, sig, "s3cret")).toBe(false);
    expect(verifySignature(body, null, "s3cret")).toBe(false);
    expect(verifySignature(body, "sha256=abc", "s3cret")).toBe(false);
  });
});
