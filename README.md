# La Recette

Restaurant ordering app (customer storefront + admin back office). Next.js 16 (App Router, Cache Components), PostgreSQL 16 + Drizzle, Better Auth, Cloudinary.

## Run it

```bash
cp .env.example .env    # fill POSTGRES_PASSWORD, BETTER_AUTH_SECRET, ADMIN_EMAIL/PASSWORD
docker compose up -d --build                                   # prod-like
docker compose -f compose.yml -f compose.dev.yml up --build    # dev (hot reload, DB on 127.0.0.1:5432)
```

`migrate` runs the migrations and an idempotent seed (the admin account plus a sample menu when the catalog is empty), then exits. `web` starts after it.

Scripts: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm db:generate` (after schema changes), `pnpm db:migrate`, `pnpm db:seed`, `pnpm db:studio`.

## Architecture

```
src/
  lib/            pure, shared client+server: pricing rules, zod validators, money, order statuses
  server/
    db/           Drizzle schema (auth, menu, deals, orders) + client
    auth/         Better Auth config; session helpers (getCurrentUser / requireUser / requireAdmin)
    actions/      Server Actions, all built with defineAction() (auth → role → rate limit → zod → safe errors)
    services/     business logic and data access; admin reads call requireAdmin()
    cloudinary.ts signed uploads, response verification, asset cleanup
  components/     mobile-first UI: ui.tsx primitives, layout/ (AppShell, headers), menu/ (Glovo-style storefront)
  app/            routes: (shop), (auth), admin/*
```

### Menu model
- **Modifier groups** are reusable option libraries (`kind`: sauce | extra | option), for example "Sauces" or "Gratiné". Each option has a price.
- **Product sections** attach a group to a product with rules: `minSelect`, `maxSelect`, `freeQuantity`, `maxPerOption`. The same group can be attached more than once. Example: "2 sauces included" (free 2) plus "extra sauces" (paid). The free units go to the cheapest picks.
- **Deals** are combos with a fixed price. Each slot lists its allowed products, with an optional upcharge. Paid modifiers on a chosen product are added to the deal price.
- **Money** is integer centimes (MAD). **Orders** store snapshots of names and prices, so later menu edits never change past orders.

### Ordering (WhatsApp)
- Checkout needs no account. The customer picks delivery or pickup and enters their name, address and notes. When they tap "Commander sur WhatsApp", the server prices the cart, **saves the order** (`PENDING`, with a short number like `n°1042`), and returns a `wa.me/<WHATSAPP_NUMBER>` link with the order typed in. The customer presses send.
- The message is built in `lib/whatsapp.ts` from the same priced lines that are saved, so the message and the dashboard always agree. It covers paid modifiers, partly free sections, deal components with upcharges, quantities, the delivery fee (shown only when non-zero) and payment.
- The browser keeps the sent order next to the cart. If the customer edits and re-sends, the new order cancels the previous one, as long as it is still `PENDING` (it is authorised by a random `guest_token`), and the message says "Remplace la commande n°…". Once staff act on an order, it can no longer be replaced.
- Dashboard (`/admin/orders`): it refreshes every 20 s. It shows how many orders are waiting for confirmation, today's order count and takings (Morocco time, cancelled orders excluded), and tabs per status. "En attente" orders older than an hour are greyed out because they were probably never sent. Staff confirm an order when the matching WhatsApp message arrives.
- The WhatsApp number is set in **Réglages** (`/admin/settings`). Until one is saved there, the `WHATSAPP_NUMBER` env var is used, read at runtime. Both accept Moroccan or international numbers (`0612345678`, `212612345678`, `+212 6 12 34 56 78`), and local numbers get the 212 prefix. With neither set, checkout says ordering is unavailable.
- **Réglages** (`/admin/settings`), a single `store_settings` row. Until it is first saved, the defaults in `lib/restaurant.ts` apply.
  - Pause switch with an optional message for customers. The menu stays visible and ordering closes.
  - Delivery: on/off, fee, minimum order, announced ETA. Pickup: on/off, restaurant address. At least one of the two must stay on.
  - Weekly opening hours in Morocco time, one range per day. A range can run past midnight (18:00–02:00). Outside the hours, the menu shows when the restaurant reopens and checkout is closed.
  - The district and city shown on the menu.
  - The storefront reads the settings through a cache that is cleared on save. `placeOrder` re-checks all of them from the DB, so a stale page can't get around a pause, the hours or the delivery minimum. The rules are pure functions in `lib/opening-hours.ts` and `lib/restaurant.ts`, with tests.

### Languages (French / Arabic, RTL)
- French at `/…`, Arabic at `/ar/…`. Every route lives under `app/[lang]`. `proxy.ts` rewrites unprefixed URLs to `/fr/…`, sets the `x-locale` request header and remembers the choice in a `locale` cookie. A first visit with an Arabic browser goes to `/ar`. The header switcher links to `/fr/…` or `/ar/…`. The routing rules are pure (`i18n/routing.ts`), with tests.
- Strings live in `src/i18n/messages/{fr,ar}/*.ts`. French is the source: a key missing from (or added to) another locale fails `tsc`. Tests check placeholders and Arabic plural forms (zero/one/two/few/many/other).
  - Server Components: `const { t } = await getI18n()`. This reads the `[lang]` root param, so it is safe inside `use cache`.
  - Client Components: `const { t } = useI18n()`.
  - Server Actions: `ctx.i18n` from `defineAction`, which reads the proxy's header. Services throw `ActionError.key("errors.…")`.
  - Pure helpers (`lib/*`) take the `I18n` object. It also formats money, dates and times, with Western digits.
- Validation messages are dictionary keys (`"validation.required"`). `validate()` in `i18n/zod.ts` translates them, together with zod's own messages. Both forms and actions use it.
- Menu content: the plain columns hold French. A `translations` jsonb column holds the rest (`{ ar: { name } }`), edited in each admin form's "Traduction" section and falling back to French when empty. `localize()` (`i18n/content.ts`) swaps the texts in at any depth. Storefront getters return localized data. Order lines snapshot the French name plus its translations. A new language needs no migration.
- Navigation: import `Link`, `useRouter` and `usePathname` from `@/i18n/navigation` and use `localizedRedirect`. ESLint blocks the Next.js originals.
- RTL: use logical utilities only (`ms-/me-/ps-/pe-/start-/end-/text-start/border-s`), `BackIcon`/`ForwardIcon` for arrows, and `dir="ltr"` on phone, number and money inputs. Radix gets the direction from `I18nProvider`.
- To add a language: add it to `LOCALES` and `LOCALE_META` in `i18n/config.ts`, then write its dictionary.

### Security
- Authorization is enforced in actions and services, never only in `proxy.ts`. The proxy only redirects early as a UX nicety.
- Sign-up always creates a `customer`, because `role` is `input: false`. The first admin is created by the seed.
- Checkout prices are recomputed on the server from the DB (`services/cart-pricing.ts`, using `lib/pricing.ts`). Client prices are ignored.
- Rate limits:
  - Better Auth limits sign-in and sign-up (stored in the DB).
  - An in-memory limiter covers order placement (public, 5/min per IP), cart quotes and upload signing. It assumes a single container; move it to Redis if you scale out.
- Other hardening:
  - security headers and CSP in `next.config.ts`
  - non-root container user and `no-new-privileges`
  - the DB is on an internal-only network

### Images (Cloudinary)
- The admin uploads from the browser **directly** to Cloudinary, using a short-lived signature.
- An incoming transformation (`c_limit,w_1600,h_1600/q_auto:good`) shrinks originals at upload time.
- On save, the server verifies the response signature and checks the asset is in the `la-recette/*` folder.
- Delivery uses `f_webp,q_auto,w_<n>` through a custom `next/image` loader. WebP was chosen over `f_auto`, which served JPEG in testing.
- Replaced or deleted images are removed from Cloudinary.
- `pnpm db:sample-images` gives the sample menu photos: it uploads them to Cloudinary with the same folder and incoming transformation as admin uploads, and only fills items that have no image. Photos are from Pexels (free licence). It needs `DATABASE_URL` and the Cloudinary keys, which it reads from `.env`.

Required env vars (Console → Settings → API Keys): `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`. The cloud name is inlined at build time, so rebuild `web` after setting it.

## Before deploying
- Set `BETTER_AUTH_URL` to the public HTTPS origin.
- Configure Caddy `trusted_proxies` (for example for Cloudflare). The rate limiters read the client IP from `X-Forwarded-For`, so only trusted proxies should set it.
- Build for ARM64: `docker buildx build --platform linux/arm64 --target runner .`

## Continuous deployment
Every push to `main` (or a manual run) of `.github/workflows/build-push.yml` does two things:
1. It builds the ARM64 `web` and `tools` images and pushes them to GHCR, tagged `latest` and `sha-<commit>`.
2. It SSHes into the VM and runs `/srv/restaurant-stack/deploy.sh sha-<commit>`: pull, migrate and seed, restart `web`, health check.

`/srv/restaurant-stack/` holds copies of `deploy/compose.prod.yml` (saved as `docker-compose.yml`) and `deploy/deploy.sh`. It is not a git checkout, so copy those files over again when you change them.

One-time setup, in GitHub → Settings → Secrets and variables → Actions:
- **Secrets:**
  - `SSH_HOST`: the server's IP.
  - `SSH_USER`: for example `ubuntu`.
  - `SSH_KEY`: a private key whose public half is in the server's `~/.ssh/authorized_keys`.
- **Variable (optional):** `DEPLOY_DIR`, to use a directory other than `/srv/restaurant-stack`.

The server must already be logged in to GHCR if the packages are private: `docker login ghcr.io`.
