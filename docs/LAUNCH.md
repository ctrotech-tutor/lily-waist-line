# Launch runbook — Lily Waist Line

Cutover from the live legacy store to this rewrite on the **new** Supabase project
(`ojtflycdjysarebfjitd`, us-east-1). The live database is never migrated in place.

Last verified against the live Supabase and Vercel projects on 2026-12-28
(connector audit; secret values were not read). Checked items below were
confirmed present/enabled at that time. Unchecked items still need a human
step, usually in a dashboard or in Admin → Settings.

## 1. Supabase project (new)

- [x] Migrations applied in order: `0001_init.sql`, `0002_security_storage_seed.sql`,
      `0003_reviews_and_payment_reminders.sql`, `0004_stock_notifications_and_cart_reminders.sql`,
      `0005_bundles_journal_photos_loyalty.sql`, `0006_lifecycle_activation.sql`,
      `0007_observability_health.sql` (history records 0003+; 0001/0002 were applied
      directly at project setup. Verified 2026-12-28: all 15 core tables present.)
- [x] Buckets exist: `product-images` (public), `user-avatars` (public), `payment-proofs` (private)
      (verified 2026-12-28)
- [x] Auth: email confirmations ON (`mailer_autoconfirm` off), unverified sign-in blocked
      (verified 2026-12-28: autoconfirm off, unverified sign-in not allowed)
- [x] **Google provider**: Authentication → Providers → Google enabled with production
      client/secret; redirect `https://ojtflycdjysarebfjitd.supabase.co/auth/v1/callback`
      (provider enabled verified 2026-12-28; credential values live in Supabase)
- [x] Redirect URLs include `https://www.lilywaistline.com/auth/callback` (+ localhost for dev)
      (verified 2026-12-28: site URL is the www production host and the allow list
      covers www and apex paths plus localhost)
- [ ] Auth webhook configured → `POST https://www.lilywaistline.com/api/webhooks/supabase-auth`
      with the `SUPABASE_AUTH_WEBHOOK_SECRET` (HMAC) — syncs profile soft-deletes
      (route exists in the repo; the Supabase-side registration is not visible
      through the audit API, so confirm it in the Supabase dashboard)

## 2. Environment (Vercel project)

Set every variable from `.env.example`. Highlights (verified present for
production and preview on 2026-12-28, values not read):

- [x] `NEXT_PUBLIC_APP_URL` (set; the production site URL is the www host)
- [ ] `DATABASE_URL` (6543 pooled) + `DIRECT_URL` (5432) with URL-encoded password.
  The pooled host's cluster prefix is per-project (`aws-2` for this project) — copy it
  exactly from the Supabase dashboard; a wrong prefix fails at runtime with
  `(ENOTFOUND) tenant/user … not found` (P2039) and the storefront silently renders empty.
- [x] `CRON_SECRET` (generate new if rotating: `openssl rand -hex 32`
- [x] `RESEND_API_KEY` (preferred) or `SMTP_*`; `EMAIL_FROM` on a verified domain
      (both Resend key and SMTP settings present; sender domain is the Resend
      verified sending domain)
- [x] `UPSTASH_REDIS_REST_URL/TOKEN` for durable rate limiting
- [x] `SKIP_ENV_VALIDATION` **not** set in production (absent at audit)
- [x] All other runtime variables from `.env.example` are present except
      `GOOGLE_CLIENT_ID/SECRET`, `NEXT_PUBLIC_SITE_DOMAIN`, and
      `SUPABASE_DB_PASSWORD`, which the runtime does not need (Google
      credentials live in the Supabase provider config; the site-domain and
      DB-password variables are unused by the deployed app)

## 3. Cron

`vercel.json` schedules `GET /api/cron/reservations` **daily** at 00:00 UTC — a sub-daily
schedule makes Vercel reject the whole deployment on the Hobby plan (this bit us once:
`Hobby accounts are limited to daily cron jobs`). The route sweeps expired checkout holds
and expires unpaid orders past the 24h window; both are logical checks, so a daily run is
correct, just less prompt. For tighter sweeps, upgrade to Vercel Pro and restore
`*/5 * * * *`, or point an external scheduler at the URL with
`Authorization: Bearer <CRON_SECRET>`. Verify once: expect `401` without the secret,
`200 {"ok":true,...}` with it. Each sweep also records an automation run and email
delivery outcomes (migration `0007_observability_health.sql`); check Admin →
Analytics → "Funnel and automation health" after the first run.

Audit flag (2026-12-28): the schedule is enabled in Vercel, but production has
zero `AutomationRun` and zero `EmailDeliveryLog` rows. Recording is fail-soft,
so this means either the daily cron has not authenticated successfully yet or
recording is failing silently. Next step: trigger the route once manually with
the `CRON_SECRET` copied from the Vercel dashboard, confirm a SUCCESS
`AutomationRun` row appears (Admin → Analytics health panel), and check the
Vercel cron invocation logs if it does not.

## 4. Store configuration (Admin → Settings)

- [ ] Payment destinations: real Cash App handle / PayPal email(+handle) saved and enabled
      (audit 2026-12-28: both methods are enabled but still hold the demo seed
      destinations from `supabase/seed/demo-catalog.sql`. Plan decided
      2026-12-28: keep demo destinations through the E2E browser proof, then
      set the real ones on launch day in Admin → Settings. Never paste payment
      details into chat, tickets, or this document.)
- [ ] **Remove demo data**: if `supabase/seed/demo-catalog.sql` was ever applied, use
      Admin → Settings → Danger zone → Clear all data (typed confirmation), then create the
      real catalog. Never run the demo seed in production.
      (audit 2026-12-28: demo catalog is live. It was expanded the same day
      with the rich demo seed (`supabase/seed/demo-rich-catalog.sql`): 9 demo
      products, 6 journal posts, 10 demo reviews, 4 demo customer photos,
      2 bundles, 2 coupons, plus 1 demo order. Plan: keep it until the E2E
      browser proof has run on it, then wipe on launch day in the same
      sitting as setting the real payment destinations and adding the real
      catalog, so the store never takes real orders against demo data.)
- [ ] Create real products via Admin → Products (or seed SQL kept private)

## 5. Domain & DNS

- [x] `lilywaistline.com` → Vercel; `www` canonical redirect to apex or vice-versa consistently
      (verified 2026-12-28: `www` is canonical, apex redirects to `www`.
      `admin.lilywaistline.com` serves the admin panel directly: the Vercel
      domain redirect to `www` was removed and middleware rewrites bare paths
      on that host to `/admin/...` (`src/lib/config/admin-host.ts`), while auth
      and API paths stay unprefixed. `www/admin` keeps working too.)
- [x] `NEXT_PUBLIC_APP_URL` matches the canonical host (auth callbacks + emails depend on it)
- [x] TLS active; preview deploy checked on the production domain before promoting
      (production domain serving the current deployment verified 2026-12-28)

## 6. Smoke checklist (production)

- [x] `/` and `/shop` render with products; product page variant/stock correct
      (fetched live 2026-12-28; demo catalog only until cutover)
- [ ] Sign up → confirmation email arrives → verify → login alert email arrives
- [ ] Add to cart → checkout → place order → confirmation + payment-instructions emails arrive
- [ ] Upload payment proof → admin verifies → payment-received email; order shows timeline
- [ ] Admin fulfillment: processing → tracking (shipping email) → shipped → delivered emails
- [ ] Customer cancel of an unpaid order restocks + sends cancellation email
- [ ] Forgot password → branded reset email → reset → reset-success email
- [ ] Security headers present (`curl -I https://www.lilywaistline.com` shows CSP + HSTS)
      (CSP and HSTS are defined in `next.config.ts`; run the curl check from an
      unrestricted network to confirm them live)
- [x] CI green on the release commit (`.github/workflows/ci.yml`;
      main run 52535684111 on `2324c07` passed typecheck, lint, tests, build)
- [ ] `npm run smoke:public` passes against the production URL (run from an
      unrestricted network; the sandbox cannot reach production directly)
- [ ] Authenticated money-path proof run (see `docs/E2E_MONEY_PATH.md`) and order numbers recorded

## 7. Rollback

The legacy store and its database remain untouched until cutover is verified. To roll back,
repoint DNS to the legacy deployment; the new project's data is disposable (full JSON export
available in Admin → Settings before cutover if needed).
