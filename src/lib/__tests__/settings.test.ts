import { describe, expect, it } from "vitest";
import { fr } from "./i18n";
import { normalizePhone } from "../phone";
import { DEFAULT_SETTINGS, deliveryFeeFor, deliveryShortfall, offeredFulfilments, orderingBlock } from "../restaurant";
import { settingsInput } from "../validators/settings";

const MONDAY_1PM = new Date("2026-12-07T13:00:00+01:00");

describe("normalizePhone", () => {
  it("turns Moroccan and international spellings into wa.me digits", () => {
    expect(normalizePhone("0612345678")).toBe("212612345678");
    expect(normalizePhone("+212 6 12 34 56 78")).toBe("212612345678");
    expect(normalizePhone("00212612345678")).toBe("212612345678");
    expect(normalizePhone("33 6 12 34 56 78")).toBe("33612345678");
  });
});

describe("settingsInput", () => {
  const valid = { ...DEFAULT_SETTINGS, whatsappNumber: "06 12 34 56 78" };
  const issuesOf = (input: unknown) => settingsInput.safeParse(input).error?.issues.map((i) => i.path.join("."));

  it("accepts the defaults and normalises the number", () => {
    expect(settingsInput.parse(valid).whatsappNumber).toBe("212612345678");
    expect(settingsInput.parse({ ...valid, whatsappNumber: "  " }).whatsappNumber).toBeNull();
  });

  it("rejects a number WhatsApp can't use", () => {
    expect(issuesOf({ ...valid, whatsappNumber: "12" })).toEqual(["whatsappNumber"]);
  });

  it("needs delivery or pickup", () => {
    expect(issuesOf({ ...valid, deliveryEnabled: false, pickupEnabled: false })).toEqual(["pickupEnabled"]);
  });

  it("checks each open day's times", () => {
    const hours = valid.openingHours.map((d, i) => (i === 2 ? { open: true, opens: "18:00", closes: "18:00" } : d));
    expect(issuesOf({ ...valid, openingHours: hours })).toEqual(["openingHours.2.closes"]);
    const typo = valid.openingHours.map((d, i) => (i === 0 ? { ...d, opens: "25:00" } : d));
    expect(issuesOf({ ...valid, openingHours: typo })).toEqual(["openingHours.0.opens"]);
  });
});

describe("fulfilment rules", () => {
  const s = { ...DEFAULT_SETTINGS, deliveryFee: 1500, deliveryMinimum: 6000 };

  it("offers what is enabled, delivery first", () => {
    expect(offeredFulfilments(s)).toEqual(["delivery", "pickup"]);
    expect(offeredFulfilments({ ...s, deliveryEnabled: false })).toEqual(["pickup"]);
  });

  it("charges the fee and the minimum on delivery only", () => {
    expect(deliveryFeeFor(s, "delivery")).toBe(1500);
    expect(deliveryFeeFor(s, "pickup")).toBe(0);
    expect(deliveryShortfall(s, "delivery", 4500)).toBe(1500);
    expect(deliveryShortfall(s, "delivery", 7000)).toBe(0);
    expect(deliveryShortfall(s, "pickup", 1000)).toBe(0);
  });
});

describe("orderingBlock", () => {
  const s = { ...DEFAULT_SETTINGS, whatsappNumber: "212612345678" };

  it("lets customers order when open with a number", () => {
    expect(orderingBlock(s, MONDAY_1PM, fr)).toBeNull();
  });

  it("blocks without a WhatsApp number, when paused, and outside the hours", () => {
    expect(orderingBlock({ ...s, whatsappNumber: null }, MONDAY_1PM, fr)?.title).toBe("Commande en ligne indisponible");
    expect(orderingBlock({ ...s, acceptingOrders: false, pauseMessage: "Complet ce soir" }, MONDAY_1PM, fr)).toEqual({
      title: "Commandes en pause",
      message: "Complet ce soir",
    });
    expect(orderingBlock({ ...s, hoursEnabled: true }, new Date("2026-12-07T09:00:00+01:00"), fr)).toEqual({
      title: "Restaurant fermé",
      message: "Le restaurant est fermé. Il rouvre aujourd'hui à 12h.",
    });
  });
});
