import { describe, expect, it } from "vitest";
import { ar, fr } from "./i18n";
import {
  DEFAULT_WEEK,
  nextOpening,
  openingAt,
  statusLabel,
  storeStatus,
  type DayHours,
  type OrderingHours,
  type WeeklyHours,
} from "../opening-hours";

// Morocco is UTC+1 in December. 7 Dec 2026 is a Monday.
const at = (day: number, time: string) => new Date(`2026-12-${String(7 + day).padStart(2, "0")}T${time}:00+01:00`);
const MON = 0;
const FRI = 4;
const SAT = 5;
const SUN = 6;

const closed: DayHours = { open: false, opens: "12:00", closes: "23:00" };
const week = (patch: Record<number, DayHours>): WeeklyHours => DEFAULT_WEEK.map((d, i) => patch[i] ?? d);

describe("openingAt", () => {
  it("is open between opening and closing, closing time excluded", () => {
    expect(openingAt(DEFAULT_WEEK, at(MON, "12:00"))).toEqual({ open: true, closesAt: "23:00" });
    expect(openingAt(DEFAULT_WEEK, at(MON, "22:59")).open).toBe(true);
    expect(openingAt(DEFAULT_WEEK, at(MON, "23:00")).open).toBe(false);
    expect(openingAt(DEFAULT_WEEK, at(MON, "11:59")).open).toBe(false);
  });

  it("runs past midnight when closing comes before opening", () => {
    const late = week({ [FRI]: { open: true, opens: "18:00", closes: "02:00" }, [SAT]: closed });
    expect(openingAt(late, at(FRI, "23:30"))).toEqual({ open: true, closesAt: "02:00" });
    // Saturday is closed, but Friday's evening is still going.
    expect(openingAt(late, at(SAT, "01:30"))).toEqual({ open: true, closesAt: "02:00" });
    expect(openingAt(late, at(SAT, "02:00")).open).toBe(false);
  });

  it("treats a midnight closing as the end of the day", () => {
    const midnight = week({ [MON]: { open: true, opens: "12:00", closes: "00:00" } });
    expect(openingAt(midnight, at(MON, "23:59")).open).toBe(true);
    expect(openingAt(midnight, at(1, "00:00")).open).toBe(false);
  });

  it("is closed on closed days", () => {
    expect(openingAt(week({ [MON]: closed }), at(MON, "13:00")).open).toBe(false);
  });
});

describe("nextOpening", () => {
  it("finds later today, then the next open day", () => {
    expect(nextOpening(DEFAULT_WEEK, at(MON, "09:00"))).toEqual({ inDays: 0, day: MON, opens: "12:00" });
    expect(nextOpening(DEFAULT_WEEK, at(MON, "23:30"))).toEqual({ inDays: 1, day: 1, opens: "12:00" });
    const weekendOff = week({ [SAT]: closed, [SUN]: closed });
    expect(nextOpening(weekendOff, at(FRI, "23:30"))).toEqual({ inDays: 3, day: MON, opens: "12:00" });
  });

  it("is null when every day is closed", () => {
    expect(nextOpening(DEFAULT_WEEK.map(() => closed), at(MON, "13:00"))).toBeNull();
  });
});

describe("storeStatus", () => {
  const base: OrderingHours = { acceptingOrders: true, pauseMessage: null, hoursEnabled: true, openingHours: DEFAULT_WEEK };

  it("is paused whatever the hours when orders are off", () => {
    expect(storeStatus({ ...base, acceptingOrders: false, pauseMessage: "Complet" }, at(MON, "13:00"))).toEqual({
      open: false,
      reason: "paused",
      message: "Complet",
    });
  });

  it("is always open without hours", () => {
    expect(storeStatus({ ...base, hoursEnabled: false }, at(MON, "04:00"))).toEqual({ open: true, closesAt: null });
  });

  it("follows the hours, with the next opening when closed", () => {
    expect(storeStatus(base, at(MON, "13:00"))).toEqual({ open: true, closesAt: "23:00" });
    expect(storeStatus(base, at(MON, "09:00"))).toEqual({ open: false, reason: "closed", next: { inDays: 0, day: MON, opens: "12:00" } });
  });
});

describe("labels", () => {
  it("writes times each language's way", () => {
    expect([fr.time("18:00"), fr.time("09:30")]).toEqual(["18h", "9h30"]);
    expect([ar.time("18:00"), ar.time("09:30")]).toEqual(["18:00", "9:30"]);
  });

  it("says when the restaurant closes or reopens", () => {
    expect(statusLabel({ open: true, closesAt: "23:00" }, fr)).toBe("Ouvert jusqu'à 23h");
    expect(statusLabel({ open: true, closesAt: null }, fr)).toBe("Ouvert");
    expect(statusLabel({ open: false, reason: "closed", next: { inDays: 1, day: 1, opens: "12:00" } }, fr)).toBe("Fermé · ouvre demain à 12h");
    expect(statusLabel({ open: false, reason: "closed", next: { inDays: 3, day: MON, opens: "12:30" } }, fr)).toBe("Fermé · ouvre lundi à 12h30");
    expect(statusLabel({ open: false, reason: "paused", message: null }, fr)).toBe("Commandes en pause");
  });

  it("says it in Arabic too", () => {
    expect(statusLabel({ open: true, closesAt: "23:00" }, ar)).toBe("مفتوح حتى 23:00");
    expect(statusLabel({ open: false, reason: "closed", next: { inDays: 3, day: MON, opens: "12:30" } }, ar)).toBe(
      "مغلق · يفتح يوم الاثنين على الساعة 12:30",
    );
  });
});
