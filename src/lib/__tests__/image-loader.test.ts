import { afterAll, describe, expect, it, vi } from "vitest";

vi.stubEnv("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME", "demo");
const { default: loader } = await import("../image-loader");
afterAll(() => vi.unstubAllEnvs());

describe("image loader", () => {
  it("builds a resized WebP Cloudinary URL for public IDs", () => {
    expect(loader({ src: "la-recette/products/abc", width: 640 })).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_webp,q_auto,c_limit,w_640/la-recette/products/abc",
    );
  });
});
