import { describe, expect, it } from "vitest";
import { sameIdSet } from "../order";
import { productReorderInput, reorderInput } from "../validators/menu";

const [a, b, c] = ["4b7d1c2e-8f0a-4c6b-9d3e-1a2b3c4d5e6f", "5c8e2d3f-9a1b-4d7c-8e4f-2b3c4d5e6f7a", "6d9f3e4a-0b2c-4e8d-9f5a-3c4d5e6f7a8b"];

describe("sameIdSet", () => {
  it("accepts the same ids in any order", () => {
    expect(sameIdSet([b, a, c], [a, b, c])).toBe(true);
  });
  it("rejects a missing, extra or repeated id", () => {
    expect(sameIdSet([a, b], [a, b, c])).toBe(false);
    expect(sameIdSet([a, b, c], [a, b])).toBe(false);
    expect(sameIdSet([a, a, b], [a, b, c])).toBe(false);
    expect(sameIdSet([a, b, b], [a, b])).toBe(false);
  });
});

describe("reorder input", () => {
  it("takes a non-empty list of uuids", () => {
    expect(reorderInput.safeParse({ ids: [a, b] }).success).toBe(true);
    expect(reorderInput.safeParse({ ids: [] }).success).toBe(false);
    expect(reorderInput.safeParse({ ids: ["nope"] }).success).toBe(false);
  });
  it("needs the category for products", () => {
    expect(productReorderInput.safeParse({ ids: [a] }).success).toBe(false);
    expect(productReorderInput.safeParse({ ids: [a], categoryId: c }).success).toBe(true);
  });
});
