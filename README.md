# wardrobe well

Indian women's ethnic fashion ecommerce. _Tradition, Reimagined._

A modular monolith on Next.js (App Router, Cache Components), TypeScript strict, Tailwind CSS v4, MongoDB (Mongoose) and Zod. One store, three fulfilment models (own stock, supplier, made-to-order). It is **not** a marketplace.

**Status: Milestones 01–10 complete** (foundation, brand storefront, catalogue, inventory, cart/checkout, orders/payments/shipping, admin and supplier portals, communications, AI stylist, analytics/hardening). See "Not yet built" below for real gaps.

## What is in Milestone 01

- Brand design tokens (`src/styles/tokens.css`), Cormorant Garamond / Playfair Display / Inter
- Responsive storefront shell: header, mega menu, mobile nav, footer, homepage
- Motion toolkit: word/scroll/mask reveals, scroll progress, back-to-top, tilt card, animated wishlist heart, size selector, accordion, filter drawer. All honour `prefers-reduced-motion`
- Admin layout, supplier layout and customer account area, all server-protected
- Auth foundation: bcrypt passwords, opaque server-side sessions (token HMAC-hashed in MongoDB), lockout after 5 failures, CSRF origin check, open-redirect guard
- Models: User, Role, Session, Category, Product, ProductVariant (with indexes)
- API: `/api/v1/health`, `/auth/register|login|logout|me`
- Unit and integration tests

Component preview: `/styleguide`.

## What is in Milestone 02

- Real routes for every navigation link: `/category/[slug]`, `/collections/[slug]`, `/pages/[slug]`, `/journal`, `/shop`, plus `/cart`, `/wishlist`, `/stylist`
- Brand content layer in `src/modules/cms`: info pages, journal posts and the homepage hero carousel are admin-editable (`/admin/content/*`, DB-backed via `InfoPageModel`/`JournalPostModel`/`HeroSlideModel`). Categories, collections and occasions stay static in `src/modules/cms/content.ts` for now
- Homepage: hero, category tiles, scrolling collection rail, occasion finder, parallax craft story, services
- SEO: per-page metadata, `sitemap.xml`, `robots.txt`, Organization JSON-LD
- Terms, Privacy, Cookie Policy and Refund Policy pages exist (`/pages/terms|privacy|cookie-policy|refunds`) but are marked **draft**: the policy wording needs a lawyer's review before launch (see "Before production")
- Product grids show a real "arriving soon" empty state only when a category/collection genuinely has no published products
- Unknown slugs: browsers see the not-found page; crawlers receive a real 404 (Cache Components behaviour; `dynamicParams` is not supported with it)

## Setup

Requires Node 20.9+ and a MongoDB database (MongoDB Atlas recommended).

```powershell
npm install
Copy-Item .env.example .env.local
```

Fill in `.env.local`. Required today: `MONGODB_URI` and `AUTH_SECRET` (32+ chars):

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Create indexes and system roles, then the first admin (password comes from an env var, not argv):

```powershell
npm run db:setup
$env:ADMIN_PASSWORD = "choose-a-long-password"; npm run admin:create -- you@example.com "Your Name"; Remove-Item Env:ADMIN_PASSWORD
npm run dev
```

Open http://localhost:3470. Admin lives at `/admin` (staff accounts only).

## Scripts

| Command                                  | Purpose                            |
| ---------------------------------------- | ---------------------------------- |
| `npm run dev` / `build` / `start`        | Run, build, serve                  |
| `npm run typecheck`                      | `tsc --noEmit`                     |
| `npm run lint` / `format`                | ESLint / Prettier                  |
| `npm test`                               | Unit and integration tests         |
| `npm run test:unit` / `test:integration` | One project only                   |
| `npm run db:setup`                       | Build indexes, upsert system roles |
| `npm run admin:create`                   | Create or promote a super admin    |

Integration tests start an in-memory MongoDB replica set (`mongodb-memory-server`); the first run downloads a MongoDB binary.

## Architecture notes

- **Thin routes, logic in `src/modules/*`.** Handlers validate (Zod), authorise, call a service, respond with `{ success, data, message }` / `{ success: false, error }`.
- **Authorisation is in the Data Access Layer** (`src/modules/auth/dal.ts`). `src/proxy.ts` only redirects visitors with no session cookie; it is not a security boundary. Every protected page and API route re-checks the session in the database.
- **Cache Components is on.** Anything reading cookies sits behind `<Suspense>`; protected pages stream a shell, then the gate resolves. The HTTP status of such a page can be 200 even when the gate redirects or returns not-found, but no protected content is sent.
- **Money is integer paise.** Only formatted at display time.
- **Mongoose typing:** `defineModel` in `src/models/helpers.ts` casts deliberately; passing a bare `Schema` to `mongoose.model<T>()` exhausts the TypeScript heap with Mongoose 9.
- Staff roles are RBAC (`src/modules/auth/permissions.ts`); customers and suppliers never receive staff permissions.

## Not yet built

- Mobile OTP login and Google/social sign-in (password + staff TOTP 2FA only today; see `src/models/user.model.ts`)
- Shiprocket API integration: staff enter courier and AWB by hand
- Virtual try-on (`/try-on` is a placeholder)
- Real-money redemption of loyalty points at checkout (points accrue on delivery and admins can view/adjust them; spending them against an order is not wired up)
- Sentry or other error monitoring (no DSN or package wired in)
- GSAP is not installed; add it with the first scroll-driven storytelling section that needs it

## Before production

Set up GST and invoicing with an accountant, add rate limiting at the edge (login lockout is per-account only), run `db:setup` against production, and keep dev, staging and production in separate databases.

- **Have a lawyer review the Terms & Conditions, Privacy, Cookie and Refund Policy pages** (`/pages/terms`, `/pages/privacy`, `/pages/cookie-policy`, `/pages/refunds`, editable at `/admin/content/pages`). They are drafts (`status: "draft"`, shown with an on-page notice) and must not go live unreviewed.
- Set `NEXT_PUBLIC_GA_ID` so analytics tracks from day one (it silently stays off until this is set).
- Force HTTPS at your host (most platforms auto-redirect at the edge); the app already sends HSTS and `upgrade-insecure-requests` in production.
- Run PageSpeed Insights / Lighthouse against the deployed URL once it is live; it cannot be meaningfully scored against localhost.
- If you add a public contact or lead form, rate-limit it like the existing auth/newsletter routes and consider a CAPTCHA (needs a provider key, e.g. hCaptcha/reCAPTCHA).

## Inventory (Milestone 4)

- Stock lives in **balances** (variant x warehouse or supplier). `available = onHand - reserved`.
  Counters change only through one conditional atomic update, so stock can never go negative or be oversold.
- `reserveStock` holds stock for checkout, all-or-nothing in a transaction, following the variant's
  fulfilment policy (own first, supplier first, made to order...). Holds expire after 15 minutes;
  `POST /api/v1/admin/inventory/expire` sweeps them (scheduled automatically in Milestone 8).
- Supplier stock older than the supplier's `stockFreshnessHours` is ignored, so a supplier who stops updating cannot cause overselling.
- The movement ledger (`inventoryMovements`) is append-only.
- Suppliers are staff-created, then linked to a login by setting `supplierId` on a user with `accountType: SUPPLIER`.
  The supplier portal API derives the supplier from the session, never from the request.
- `npm run db:seed` adds a "Main Warehouse" with 8 units for each non-made-to-order sample variant.

## Shopping engine (Milestone 5)

- **Bag**: one per signed-in user, or one per guest (httpOnly `ww_cart` cookie, hashed in the database, 30-day expiry).
  Signing in merges the guest bag into the account. Browsing never sets a cookie.
- **Prices are never stored in the bag.** Every view re-prices from the catalogue and flags changes.
  Pricing is a pure integer-paise function (`src/modules/pricing/pricing.ts`), GST-inclusive, with exact coupon splitting across lines.
- **Coupons**: percent or fixed, minimum bag, cap, date window, total and per-user limits. Redemption (`redeemCoupon`) is
  idempotent per order and atomic against the last use; Milestone 6 calls it when an order is created.
- **Checkout hold**: `POST /api/v1/checkout/reserve` holds stock for 15 minutes (see Inventory). Editing the bag swaps the hold;
  a customer's own hold never counts against them.
- Shipping settings live in `src/modules/pricing/constants.ts` (free above Rs 2,999, otherwise Rs 99; COD fee Rs 50).
  These are placeholders: confirm the real values.
- `npm run db:seed` also adds a sample coupon `WELCOME10` (10%, max Rs 500).

## Commerce engine (Milestone 6)

Orders, payments, refunds, shipping, returns and invoices.

- **Order flow:** `placeOrder` snapshots prices and the address, moves the checkout stock hold onto the order, counts the coupon once and opens the payment. An idempotency key makes a double-click return the first order. One open unpaid order per customer.
- **Online payment (Razorpay):** the browser result is trusted only after its HMAC signature checks out; the webhook (`POST /api/v1/webhooks/razorpay`) verifies the signature over the raw body and dedupes by event id. Browser callback and webhook can arrive together, in any order, and confirm once. An amount mismatch never confirms an order. Money arriving after cancellation is refunded automatically.
- **Cash on delivery:** a 6-digit code (hashed, 10-minute expiry, 5 attempts, 3 sends, 60 s cooldown) must be confirmed before the order is real. COD is switched off until a real code sender exists (WhatsApp/SMS arrive in Milestone 8).
- **Cancel / refund / return:** cancel until shipped (stock returns, coupon handed back, online payment refunded). Refunds claim the refundable amount atomically before money moves, so concurrent refunds cannot exceed what was paid. Returns: 7 days after delivery, approve/reject/receive, pro-rata refund, optional restock.
- **Invoices:** sequential `WW/<FY>/000001`, CGST+SGST in the seller's state, IGST elsewhere, written once.
- **Unpaid orders** expire after 30 minutes. Until the scheduler arrives (Milestone 8) run `POST /api/v1/admin/orders/expire` (staff) to sweep.

### Configuration

Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (test keys first) and the `SELLER_*` values used on invoices. Local testing only: `PAYMENT_GATEWAY=mock` and `NOTIFY_MODE=console` (both refuse to work unless the app URL is localhost).

### Not yet verified against live services

The Razorpay REST calls and checkout.js integration follow Razorpay's public docs but have not been run against a real account. Shiprocket is not integrated: staff enter courier and AWB by hand. COD codes are not delivered to real phones yet.

## Admin and supplier portals (Milestone 7)

Dashboard (net revenue after refunds, orders to process, open returns, failed refunds, low stock), customers (search, block, segment tags, loyalty points), staff, roles, audit log, and a supplier portal (own purchase orders, mark dispatched, stock upload). Customers earn 1 loyalty point per ₹100 spent, credited when an order is delivered; the balance shows on their account page, and admins can view/adjust it and tag customers into segments from `/admin/customers/[id]`. Safeguards: staff can only grant permissions they hold, cannot change their own roles, the last active super admin is protected, built-in roles are immutable, blocking or changing a role or password revokes sessions, and the audit log is append-only. Suppliers see only their own orders; others get "not found".

## Communication and marketing (Milestone 8)

Emails go through a database outbox (`notifications`): one message per event key, claimed atomically, retried with back-off up to 5 times, then shown as FAILED in **Admin > Messages** for a human. Order confirmed / shipped / delivered / cancelled, refund and return updates, abandoned-cart reminder (once per bag), back-in-stock, newsletter and campaigns (opted-in subscribers only, unsubscribe link in every one). COD codes go over a WhatsApp authentication template; **COD stays off until WhatsApp is configured**.

Scheduler: `POST /api/v1/internal/cron` with `Authorization: Bearer $CRON_SECRET` (min 24 chars; endpoint is disabled until set). Call it every 5 minutes from any scheduler. It expires unpaid orders and reservations, repairs half-confirmed orders, sends the outbox, and runs the reminder and back-in-stock jobs. Redis/BullMQ is not used: the Mongo outbox does the same job without extra infrastructure.

Environment: `RESEND_API_KEY`, `EMAIL_FROM`, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_OTP_TEMPLATE`, `CRON_SECRET`. With none set, mail is recorded as SKIPPED rather than queued forever.

## AI features (Milestone 9)

`/stylist` recommends in-stock products for a described occasion. The model only sees buyable products and answers with ids; names, images and prices always come from the catalogue, invented or sold-out ids are dropped, and the customer's text is passed as data. Without `ANTHROPIC_API_KEY` (or if the model fails) it falls back to keyword matching. Admin copy drafting: `POST /api/v1/admin/ai/product-copy` returns a draft for an editor; nothing is published automatically. Public AI routes are rate limited. Virtual try-on is not built.

## Analytics and hardening (Milestone 10)

GA4 loads only if `NEXT_PUBLIC_GA_ID` is set and the visitor accepts the cookie banner; events: view_item, add_to_cart, begin_checkout, purchase, search, sign_up (no personal data). Security headers include a Content-Security-Policy, HSTS, frame denial and a COOP header. Public and auth endpoints are rate limited per client address (Mongo-backed, atomic). Sentry is not wired: no DSN or package was provided.

## Security checklist and SEO

Security, mapped to this stack (MongoDB, not Supabase):

- **Injection:** every input is parsed by Zod (operator objects like `{"$ne":""}` are rejected), regex searches are escaped, no raw query strings. **XSS:** React escapes output, JSON-LD escapes `<`, and a Content-Security-Policy is set. **CSRF:** SameSite=Lax HttpOnly cookies plus an Origin check on every state-changing API. **SSRF:** the server fetches only fixed provider hosts; user-supplied URLs go through `isSafePublicUrl` (https, no credentials, no private or internal hosts).
- **Uploads:** Cloudinary signed uploads allow only jpg/png/webp/avif; before an image attaches, the server asks Cloudinary what was really stored and deletes anything that is not a raster image under 10 MB. This is not antivirus: add a malware-scan add-on if non-admins ever upload.
- **Access:** object-level checks (customers only see their own orders and addresses; suppliers only their own), server-side permission checks on every route, per-IP and per-account rate limits, bcrypt passwords, **TOTP two-step verification** with encrypted secrets, single-use recovery codes and replay protection (`/account/security`). Set `REQUIRE_STAFF_MFA=true` to make it mandatory for staff once every admin has enrolled. Row-level security (Supabase RLS) does not apply: access control lives in the server data layer.
- **Secrets:** sessions are opaque HttpOnly cookies hashed with `AUTH_SECRET` (placeholder-looking secrets are rejected); no API key is exposed to the browser (only the public Cloudinary cloud name and GA id); there are no default credentials, `admin:create` requires `ADMIN_PASSWORD`.
- **Config:** no CORS headers (same-origin API), webhook signatures verified, browser source maps off, no sensitive logs, `npm audit` reports 0 vulnerabilities. Keep dependencies updated.

SEO: `/sitemap.xml` (static pages plus every published product), `/robots.txt`, `/llms.txt` (a proposed format that guides AI tools; **not** a ranking trick and no engine promises to read it), Open Graph and Twitter tags with a default share image and per-product images, canonical URLs, JSON-LD. Set `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION`, deploy, then add the site in Google Search Console and Bing Webmaster Tools, verify, and submit `/sitemap.xml` (those steps need your accounts).
