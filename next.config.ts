import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// No nonces yet (keeps pages cacheable); HSTS / HTTPS redirect are handled at the edge (Caddy/Cloudflare).
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://res.cloudinary.com",
  "font-src 'self'",
  "connect-src 'self' https://api.cloudinary.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // Dev through an ngrok tunnel (WhatsApp sandbox, see README). Kept static on purpose: reading
  // .env values here made the dev config differ between loads, which put pages in a reload loop.
  ...(isDev && { allowedDevOrigins: ["*.ngrok-free.app", "*.ngrok-free.dev", "*.ngrok.app"] }),
  cacheComponents: true,
  partialPrefetching: true,
  // All images are Cloudinary public IDs; Cloudinary resizes, not the VM.
  images: { loader: "custom", loaderFile: "./src/lib/image-loader.ts" },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
