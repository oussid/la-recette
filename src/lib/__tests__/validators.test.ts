import { describe, expect, it } from "vitest";
import { canTransition, nextStatuses } from "../order-status";
import { parseMAD } from "../money";

describe("order status transitions", () => {
  it("follows the delivery flow", () => {
    expect(nextStatuses("READY", "delivery")).toEqual(["OUT_FOR_DELIVERY", "CANCELLED"]);
    expect(nextStatuses("READY", "pickup")).toEqual(["COMPLETED", "CANCELLED"]);
  });
  it("blocks invalid jumps and terminal states", () => {
    expect(canTransition("PENDING", "COMPLETED", "pickup")).toBe(false);
    expect(canTransition("COMPLETED", "CANCELLED", "pickup")).toBe(false);
    expect(canTransition("PENDING", "CONFIRMED", "delivery")).toBe(true);
  });
});

describe("parseMAD", () => {
  it("parses decimal input to centimes", () => {
    expect(parseMAD("45")).toBe(4500);
    expect(parseMAD("45,5")).toBe(4550);
    expect(parseMAD("0.99")).toBe(99);
    expect(parseMAD("-1")).toBeNaN();
    expect(parseMAD("1.234")).toBeNaN();
  });
});
