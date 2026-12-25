# Timber & Flame Firewood — website & online shop

Online shop for Timber & Flame Firewood (Crieff, Perthshire): firewood, kindling and road salt with basket, checkout, delivery zones, Stripe-ready card payments, order emails and an owner admin area.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Postgres + Drizzle ORM · Stripe Checkout · Resend (email)

---

## Quick start (local)

```bash
npm install
cp .env.example .env          # then fill in DATABASE_URL at minimum
npm run db:migrate            # create tables
npm run db:seed               # load products, prices, delivery zones, settings
npm run admin:hash -- "choose-a-long-password"   # paste results into .env
npm run dev                   # http://localhost:3000
```

## Deploying to Vercel

1. Push this folder to a GitHub repo and import it in Vercel.
2. **Storage → Create → Neon Postgres** (sets `DATABASE_URL`). Set `DIRECT_URL` to the unpooled URL.
3. Add the other variables from `.env.example` (at least `NEXT_PUBLIC_SITE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `SESSION_SECRET`).
4. From your machine, with the production `DIRECT_URL` in `.env`: `npm run db:migrate && npm run db:seed`.
5. Deploy. Visit `/admin/login`.

## Where to change things

| What | Where | Rebuild needed? |
|---|---|---|
| Prices, product names/descriptions, hide/show a product | `/admin/products` | No |
| Product photos | Add the file to `public/images/` and deploy, then set its path in `/admin/products` | Yes |
| Delivery zones, charges, postcode prefixes | `/admin/delivery` | No |
| Phone, email, address, availability text, stand location, banner, pay-later / collection on/off | `/admin/settings` | No |
| Order status, mark pay-later orders paid, confirm a TBC delivery charge | `/admin/orders/…` | No |
| Brand name, tagline, town | `config/business.ts` | Yes |
| First-run defaults (seed data) | `config/catalog.ts`, `config/business.ts` | Re-seed |

## Delivery rules

- Customer's postcode is matched to a zone on the **server**. Default: `PH7` (Crieff district) → **free**; everything else → **Outside Crieff**, charge **not set**.
- Charge blank = "to be confirmed": customers can still order ("order now, pay later"), the owner confirms the charge by phone and can enter it on the order. Card payment is disabled for that zone until a price is set, so nobody is ever charged a made-up amount.
- To add a zone later (e.g. Comrie `PH6`, Auchterarder `PH3`): add it to `DEFAULT_DELIVERY_ZONES` in `config/catalog.ts` with a `sortOrder` below 99 and run `npm run db:seed` (existing zones and prices are left alone). It then appears in `/admin/delivery`.

## Payments

- **Without Stripe keys:** checkout offers "Order now, pay later" only. The site never says card payment is available.
- **With Stripe:** set `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET`, and create a webhook in Stripe → Developers → Webhooks:
  - URL: `https://YOUR-DOMAIN/api/stripe/webhook`
  - Events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`
- An order is marked **Paid only by the signed webhook**, never by the browser returning from Stripe, and only if the amount Stripe collected equals the server-calculated total.

## Security notes

- The browser sends only product IDs + quantities. Every price, delivery charge and total is computed server-side from the database (`lib/orders.ts`).
- Checkout input validated with Zod; honeypot field; same-origin check; per-IP rate limit.
- No card data touches this site (Stripe hosted checkout).
- Admin: no default password. bcrypt hash in env, signed httpOnly session cookie (12h), login rate limit, and every admin page/action re-checks the session.
- Customer order pages use an unguessable token URL, not the order number.
- Security headers + CSP in `next.config.ts`.
- The in-memory rate limiter is per server instance; for stronger protection swap `lib/rate-limit.ts` for Upstash Redis.

## Preview deployments

Vercel previews use the live database, so `lib/preview.ts` makes them safe to click around: when `VERCEL_ENV` is `preview`, checkout prices the order as normal but saves nothing and sends nothing (it shows a sample confirmation at `/order/preview`), card payments are off, and admin changes are refused. To try preview mode locally, run `VERCEL_ENV=preview npm run dev`.

## Sold out and product names

- Sold-out products are listed in `SOLD_OUT_PRODUCT_IDS` in `config/catalog.ts` and need a deploy to change.
- The shop groups softwood and hardwood by reading product names such as "Fully Seasoned Pickup Load — Softwood" (`lib/products.ts`). A product with any other name is shown on its own.

## Scripts

`dev` · `build` · `start` · `lint` · `typecheck` · `test` · `format` · `db:generate` (after schema change) · `db:migrate` · `db:seed` (`-- --reset` to restore defaults) · `db:studio` · `admin:hash`

## Project structure

```
app/(site)/        public pages: home, shop, shop/[id], delivery, guide, about, contact, ordering, privacy, basket, order/[token]
app/admin/         owner area (orders, products, delivery, settings, login)
app/api/           checkout + Stripe webhook
components/        UI (header, price board, product panels, basket/checkout, sections)
config/            business defaults + seed catalogue
db/                Drizzle schema, migrations, seed
lib/               pricing/delivery logic, orders, auth, email, stripe, SEO
public/images/     brand assets cut from the supplied photos
```

---

## Recovery note (20 December 2026)

This repository was recovered after the original GitHub account was
suspended. The base source was pulled file-by-file from the Vercel
deployment `dpl_5x8VnNZPuaDL6XoYwHmUjfn4Ubb7` (the original upload);
later product/pricing changes (fully/part-seasoned pickup loads and
bulk bags, softwood/hardwood options, current prices and photos) were
reconstructed from the live site and Vercel deployment history, since
git-based deployments do not expose a source file tree. The expired
48-hour promotion and the removed log-store offer / mini-game are not
included. Live products, prices and settings remain in the database
and are edited at `/admin`. Environment variable values live in
Vercel project settings — never commit them.
