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
This is the wa.me flow, used while the bot below is not configured.
- Checkout needs no account. The customer picks delivery or pickup and enters their name, address and notes. When they tap "Commander sur WhatsApp", the server prices the cart, **saves the order** (`PENDING`, with a short number like `n°1042`), and returns a `wa.me/<WHATSAPP_NUMBER>` link with the order typed in. The customer presses send.
- The message is built in `lib/whatsapp.ts` from the same priced lines that are saved, so the message and the dashboard always agree. It covers paid modifiers, partly free sections, deal components with upcharges, quantities, the delivery fee (shown only when non-zero) and payment.
- The browser keeps the sent order next to the cart. If the customer edits and re-sends, the new order cancels the previous one, as long as it is still `PENDING` (it is authorised by a random `guest_token`), and the message says "Remplace la commande n°…". Once staff act on an order, it can no longer be replaced.
- Dashboard (`/admin/orders`): it refreshes every 20 s. It shows how many orders are waiting for confirmation, today's order count and takings (Morocco time, cancelled orders excluded), and tabs per status. "En attente" orders older than an hour are greyed out because they were probably never sent. Staff confirm an order when the matching WhatsApp message arrives.
- `WHATSAPP_NUMBER` is the restaurant's number, Moroccan or international (`0612345678`, `212612345678`, `+212 6 12 34 56 78`); local numbers get the 212 prefix. It is read at runtime, so no rebuild is needed. Until it is set, checkout says ordering is unavailable.
- The UI is in French. Zod's French locale is set globally in `lib/validators/common.ts`.

### WhatsApp bot (Meta Cloud API)
When the five `WHATSAPP_*` bot variables are set, and `WHATSAPP_NUMBER` holds the bot's own number (see `.env.example`), checkout switches from the wa.me flow above to the bot. Until then nothing changes, so the code can ship before Meta is set up.

The rule is that **the bot only writes to customers who wrote to it first**. That keeps customer messages free of template charges and wanted, which protects the number's quality rating.

- **Checkout** asks for a phone number so the restaurant can call. It saves the order, staff are alerted at once, and it opens `/suivi/<token>`. That is a public tracking page whose random token is the authorisation. While the order is pending, the guest can cancel it there.
- **Following on WhatsApp is optional.** The tracking page has a "Suivre sur WhatsApp" button. It opens a chat with the bot, with `Bonjour, je veux suivre ma commande n°1042 (code K7P2Q9)` already typed. The per-order code (`order.whatsapp_code`) proves the sender has the order's page. Once the customer sends it, the bot links that chat to the order (`whatsapp_to`) and replies with where it stands.
  - Updates go out on CONFIRMED, READY (pickup only), OUT_FOR_DELIVERY and CANCELLED (`notifiesCustomer()`), and only within 24 hours of the customer's last message. There are no customer templates. Past 24 hours, the web tracker has it.
  - **STOP** ends updates. Any other message gets the order's status back, which also reopens the 24 hours.
  - Senders with a WhatsApp username may come without their phone. Replies then go to their user id (`MA.1483…`).
- **Staff** (`WHATSAPP_OWNER_NUMBERS`) get each new order as a WhatsApp message with a link to the dashboard. With `WHATSAPP_OWNER_BUTTONS=1`, the message also has one button per allowed next step.
  - A tap goes through `updateOrderStatus()`, the same as the dashboard, so the two stay in sync. Cancelling asks for confirmation, and a stale button gets a reply with the current status.
  - Staff can text anything to get the list of orders in progress.
  - Staff phones are recognised by number. Once a phone has written with both its number and its user id, it is also recognised by user id (`whatsapp_contact.user_id`).
- **Staff window:** `whatsapp_contact.last_inbound_at` tracks each staff phone's last message. When it is over 24 hours old, a new order goes out as the `nouvelle_commande` template instead. Sending "bonjour" to the bot each morning avoids that.
- **Webhook:** `POST /api/whatsapp/webhook` checks `X-Hub-Signature-256` with the app secret before reading anything, and only staff numbers may move orders. It answers 200 at once and handles the events in `after()`. Message ids are stored in `whatsapp_inbound`, so a webhook retried by Meta never applies twice.
- **Sending:** sends run after the response, and their failures are only logged. An order never fails because of WhatsApp.
- **Cost (Meta pricing since 1 Oct 2026):** each sending number gets 1,000 free in-window ("service") messages a month. Beyond that, each costs the utility rate, about $0.023 for Morocco. That is about 4 messages per followed order, or 8 with owner buttons. Templates (staff only) are billed per delivery. A payment method must be on file in WhatsApp Manager, or Meta stops delivering service messages.

#### Template (WhatsApp Manager → Message templates, category **Utility**, language **French `fr`**)
Staff only. The name and the number and order of variables must match `TEMPLATES` in `lib/whatsapp-bot.ts`.

| Name | Body | Buttons |
| --- | --- | --- |
| `nouvelle_commande` | `Nouvelle commande n°{{1}} : {{2}}, total {{3}}. Touchez un bouton ci-dessous pour la traiter.` | Quick reply `Confirmer`, Quick reply `Annuler` (in this order) |

Example values for review: `1042` / `Livraison pour Sara` / `85,00 MAD`.

#### Sandbox setup (free test number)
Run the app with `pnpm dev` on the host. The sandbox settings go in `.env.development.local`, which is git-ignored, loaded on top of `.env`, and not read by Docker. The database comes from `docker compose -f compose.yml -f compose.dev.yml up -d db`.
1. Sign up at ngrok.com and claim the free static domain (Dashboard → Domains). Run `ngrok config add-authtoken <token>`, then set `BETTER_AUTH_URL=https://<domain>` in `.env.development.local`. In dev, `next.config.ts` allows ngrok hosts for dev assets.
2. Go to developers.facebook.com, then **Create app**, and choose the "Connect with customers through WhatsApp" use case (attach or create a Business portfolio).
3. Open **WhatsApp → API Setup**. Copy the temporary access token, which lasts 24 hours, and the *Phone number ID*. Under **To**, add and verify every phone that will receive messages, up to 5: the owner's, and a different one for the "customer". The test number can't write to unverified numbers (error 131030).
4. In **App settings → Basic**, copy the *App secret*. Set `WHATSAPP_VERIFY_TOKEN` to `openssl rand -hex 16`, `WHATSAPP_OWNER_NUMBERS` to the owner's phone, and `WHATSAPP_NUMBER` to the test number's digits.
5. Start the app with `pnpm dev -p 3200`, and the tunnel with `ngrok http --url=<domain> 3200`.
6. Open **Step 2. Production setup → Configure Webhooks**. Enter the callback URL `https://<domain>/api/whatsapp/webhook` and the verify token, then **Verify and save**. Then subscribe to the **messages** field. If messages still don't arrive, the app isn't subscribed to the WhatsApp account. Run `curl -X POST https://graph.facebook.com/v26.0/<WABA id>/subscribed_apps -H "Authorization: Bearer <token>"`, where the WABA id is shown as "Messaging account ID".
7. Create the template above. Approval usually takes minutes.
8. From the owner's phone, send any message to the test number. This opens the owner's window, and the bot replies with the orders in progress. Then order on `https://<domain>`, and tap "Suivre sur WhatsApp" on the tracking page from the customer phone.

#### Going live
- Verify the Business portfolio and add the restaurant's real number in WhatsApp Manager. Its display name must be approved. Use a number that isn't active in the WhatsApp app, unless you set up Meta's coexistence onboarding.
- Add a payment method to the WhatsApp Business Account.
- In Business settings → System users, create a system user and assign it the app and the WhatsApp account. Generate a **permanent** token with `whatsapp_business_messaging` and `whatsapp_business_management`, and use it in place of the 24-hour token.
- Publish the app (Live mode). This needs a privacy-policy URL. Point the webhook at `https://<prod domain>/api/whatsapp/webhook`, then re-create the template on the live account.
- Add the variables, including `WHATSAPP_NUMBER` set to the restaurant's API number, to the server's `/srv/restaurant-stack/.env` and copy the updated `deploy/compose.prod.yml` there, then deploy. Removing any of the five variables switches checkout back to wa.me.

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
