# Launch runbook — Lily Waist Line

Cutover from the live legacy store to this rewrite on the **new** Supabase project
(`ojtflycdjysarebfjitd`, us-east-1). The live database is never migrated in place.

## 1. Supabase project (new)

- [ ] Migrations applied in order: `0001_init.sql`, `0002_security_storage_seed.sql`,
      `0003_reviews_and_payment_reminders.sql`, `0004_stock_notifications_and_cart_reminders.sql`,
      `0005_bundles_journal_photos_loyalty.sql`, `0006_lifecycle_activation.sql`,
      `0007_observability_health.sql`
- [ ] Buckets exist: `product-images` (public), `user-avatars` (public), `payment-proofs` (private)
- [ ] Auth: email confirmations ON (`mailer_autoconfirm` off), unverified sign-in blocked
- [ ] **Google provider**: Authentication → Providers → Google enabled with production
      `GOOGLE_CLIENT_ID/SECRET`; redirect `https://ojtflycdjysarebfjitd.supabase.co/auth/v1/callback`
- [ ] Redirect URLs include `https://www.lilywaistline.com/auth/callback` (+ localhost for dev)
- [ ] Auth webhook configured → `POST https://www.lilywaistline.com/api/webhooks/supabase-auth`
      with the `SUPABASE_AUTH_WEBHOOK_SECRET` (HMAC) — syncs profile soft-deletes

## 2. Environment (Vercel project)

Set every variable from `.env.example`. Highlights:

- [ ] `NEXT_PUBLIC_APP_URL=https://www.lilywaistline.com`
- [ ] `DATABASE_URL` (6543 pooled) + `DIRECT_URL` (5432) with URL-encoded password.
  The pooled host's cluster prefix is per-project (`aws-2` for this project) — copy it
  exactly from the Supabase dashboard; a wrong prefix fails at runtime with
  `(ENOTFOUND) tenant/user … not found` (P2039) and the storefront silently renders empty.
- [ ] `CRON_SECRET` — generate new: `openssl rand -hex 32`
- [ ] `RESEND_API_KEY` (preferred) or `SMTP_*`; `EMAIL_FROM` on a verified domain
- [ ] `UPSTASH_REDIS_REST_URL/TOKEN` for durable rate limiting
- [ ] `SKIP_ENV_VALIDATION` **not** set in production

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

## 4. Store configuration (Admin → Settings)

- [ ] Payment destinations: real Cash App handle / PayPal email(+handle) saved and enabled
- [ ] **Remove demo data**: if `supabase/seed/demo-catalog.sql` was ever applied, use
      Admin → Settings → Danger zone → Clear all data (typed confirmation), then create the
      real catalog. Never run the demo seed in production.
- [ ] Create real products via Admin → Products (or seed SQL kept private)

## 5. Domain & DNS

- [ ] `lilywaistline.com` → Vercel; `www` canonical redirect to apex or vice-versa consistently
- [ ] `NEXT_PUBLIC_APP_URL` matches the canonical host (auth callbacks + emails depend on it)
- [ ] TLS active; preview deploy checked on the production domain before promoting

## 6. Smoke checklist (production)

- [ ] `/` and `/shop` render with real products; product page variant/stock correct
- [ ] Sign up → confirmation email arrives → verify → login alert email arrives
- [ ] Add to cart → checkout → place order → confirmation + payment-instructions emails arrive
- [ ] Upload payment proof → admin verifies → payment-received email; order shows timeline
- [ ] Admin fulfillment: processing → tracking (shipping email) → shipped → delivered emails
- [ ] Customer cancel of an unpaid order restocks + sends cancellation email
- [ ] Forgot password → branded reset email → reset → reset-success email
- [ ] Security headers present (`curl -I https://www.lilywaistline.com` shows CSP + HSTS)
- [ ] CI green on the release commit (`.github/workflows/ci.yml`)
- [ ] `npm run smoke:public` passes against the production URL
- [ ] Authenticated money-path proof run (see `docs/E2E_MONEY_PATH.md`) and order numbers recorded

## 7. Rollback

The legacy store and its database remain untouched until cutover is verified. To roll back,
repoint DNS to the legacy deployment; the new project's data is disposable (full JSON export
available in Admin → Settings before cutover if needed).
