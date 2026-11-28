import { describe, expect, it } from "vitest";
import { orderFlow, primaryNextStatus } from "../order-status";

describe("primaryNextStatus", () => {
  it("moves orders forward along their flow, never to cancelled", () => {
    expect(primaryNextStatus("PENDING", "pickup")).toBe("CONFIRMED");
    expect(primaryNextStatus("CONFIRMED", "delivery")).toBe("PREPARING");
    expect(primaryNextStatus("PREPARING", "delivery")).toBe("READY");
  });

  it("sends ready delivery orders out, and hands ready pickup orders over", () => {
    expect(primaryNextStatus("READY", "delivery")).toBe("OUT_FOR_DELIVERY");
    expect(primaryNextStatus("READY", "pickup")).toBe("COMPLETED");
  });

  it("has nothing left once finished", () => {
    expect(primaryNextStatus("COMPLETED", "pickup")).toBeNull();
    expect(primaryNextStatus("CANCELLED", "delivery")).toBeNull();
  });
});

describe("orderFlow", () => {
  it("only includes the delivery step for deliveries", () => {
    expect(orderFlow("delivery")).toContain("OUT_FOR_DELIVERY");
    expect(orderFlow("pickup")).not.toContain("OUT_FOR_DELIVERY");
    expect(orderFlow("pickup")).toContain("READY");
  });
});
