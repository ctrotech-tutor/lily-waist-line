# Lily Waist Line

Premium waist-training & sculptwear storefront — Next.js (App Router), Supabase (Auth/Postgres/Storage), Prisma, Tailwind CSS.

Live store: [lilywaistline.com](https://www.lilywaistline.com) · Launch runbook: [docs/LAUNCH.md](./docs/LAUNCH.md) · Plan & phase history: [PLAN.md](./PLAN.md)

## Stack

- **Framework:** Next.js 16 (App Router, Server Actions, `src/` layout)
- **Auth:** Supabase Auth (email/password + Google OAuth) — single session source; Prisma profiles synced by `ensureUserProfile`
- **Data:** PostgreSQL (Supabase) via Prisma 7 (`PrismaPg` adapter, globalThis singleton)
- **Storage:** Supabase Storage — `product-images`/`user-avatars` public, `payment-proofs` private (signed URLs)
- **Payments:** manual Cash App (US) / PayPal (international) with uploaded payment proofs verified by admins
- **Inventory:** `InventoryReservation` holds — 15-min checkout holds, stock decremented at order placement, cron sweeps for expired holds and unpaid orders
- **Email:** Resend → SMTP → dev no-op (`src/lib/email/service.ts`); 14 ported templates in `src/features/notifications`
- **Rate limiting:** Upstash Redis fixed-window with in-memory fallback

## Quick start

```bash
npm install          # postinstall runs `prisma generate`
cp .env.example .env.local   # fill in Supabase project values (see below)
npm run dev          # http://localhost:3000
```

Database schema applies via the versioned SQL in `supabase/migrations/`
(`0001_init.sql`, `0002_security_storage_seed.sql`) — apply to a **new** Supabase
project only. Prisma mutation scripts (`db:migrate`, `db:push`, …) are guarded by
`tools/check-prisma-migration-history.mjs`.

### Required environment

See [.env.example](./.env.example) for the full list. Essentials:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase project (browser/admin-anon) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only admin client (storage, auth admin) |
| `DATABASE_URL` / `DIRECT_URL` | Prisma pooled (6543) / direct (5432) connection strings |
| `NEXT_PUBLIC_APP_URL` | Canonical app URL (auth redirects, emails, sitemap) |
| `CRON_SECRET` | Bearer secret for `/api/cron/reservations` (`openssl rand -hex 32`) |
| `SUPABASE_AUTH_WEBHOOK_SECRET` | HMAC secret for `/api/webhooks/supabase-auth` (64 hex chars) |
| `RESEND_API_KEY` or `SMTP_*` | Email delivery (optional in dev — no-op skip otherwise) |
| `UPSTASH_REDIS_REST_URL/TOKEN` | Rate limiting (optional in dev — memory fallback) |

Google OAuth: enable the Google provider in Supabase Dashboard → Authentication →
Providers, with redirect `https://<project-ref>.supabase.co/auth/v1/callback`.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js dev / production build / start |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm test` | All unit suites (inventory, payment, catalog, email, account, orders, database guards, security, auth, checkout, admin) |
| `npm run test:<suite>` | Single suite, e.g. `test:checkout`, `test:admin` |
| `npm run db:generate` | Regenerate Prisma client into `lib/generated/prisma` |
| `npm run email:verify` | Check email provider configuration |

CI (`.github/workflows/ci.yml`) runs install → generate → typecheck → lint →
tests → build on every push/PR.

## Architecture notes

- **Feature folders** under `src/features/*` (`auth`, `account`, `catalog`, `cart`,
  `inventory`, `payments`, `checkout`, `orders`, `admin`, `notifications`) each own
  schemas, pure policy modules (unit-tested), queries, and server actions.
  Client components import pure policy/types directly — never server barrels.
- **Money** is `Decimal` in Postgres and converted to numbers at read boundaries
  (`moneyToNumber`); order rows copy display snapshots at purchase time so later
  product/address edits never rewrite history.
- **Security:** middleware route guards + server-side `requireAdmin`/`withAdminAction`
  re-checks, ownership assertions, audited admin actions, CSP/HSTS headers
  (`next.config.ts`), RLS blocking the public Data API (Prisma uses service role).
- **Legacy code** lives in `archive/legacy/` for reference; nothing imports from it.

## Demo seed

`supabase/seed/demo-catalog.sql` seeds demo products/payment recipients/coupon into a
fresh project for development. **Do not run it in production** — clear demo data via
Admin → Settings → Danger zone before launch (see docs/LAUNCH.md).
