# Security & Architecture Audit — `lily-waist-line`

**Scope:** Full-stack deep audit (auth, authz, payments, inventory, data integrity, API routes, server actions, config, tests, ops).
**Stack reviewed:** Next.js 16 App Router, React 19, Supabase Auth + Storage, Prisma 7 (`PrismaPg` adapter), PostgreSQL, Zod, React Query, shadcn/Radix, Nodemailer, Vercel.
**Date of audit:** 2026-12-28. **Branch:** `arena/4b212bf0-lily-waist-line` @ `ea3743fc`.

> Sandbox note: `prisma generate` and the full `tsc`/test DB suite could not run (the Prisma engine/shadow DB binaries are network-blocked here). Pure-logic unit tests that don't need the generated client **all pass (7/7)**. TypeScript errors below are reported from `npx tsc --noEmit` and are flagged as such.

---

## 0. Executive summary

The codebase shows **above-average security hygiene for a small e-commerce app**: it validates all server-action input with Zod, uses `supabase.auth.getUser()` (JWT-verified, not the unverified `getSession()`), scopes every data query by `userId`, runs order creation inside a single DB transaction with idempotency + snapshots, and ships a *well-designed* Supabase Storage RLS layer (SECURITY DEFINER helpers, restrictive policies, owner-folder scoping, append-only payment proofs). Sev‑1 foundational pieces are solid.

However, there is **one deployment-critical defect that undermines the entire edge-security model**, plus several high/medium issues around admin operations, serverless scaling, and missing baselines.

| Severity | Count | Headline |
|----------|-------|----------|
| 🔴 Critical | 1 | Middleware is dead code → no edge route protection / session refresh |
| 🟠 High | 4 | No audit logging; destructive wipe orphans auth accounts & storage blobs; signup can orphan auth accounts; in-memory rate limiter ineffective serverless |
| 🟡 Medium | 5 | No CSP/HSTS; Prisma client not reused in prod (connection churn); payment-proof URL handling unverified; inconsistent page-level auth; stub routes |
| 🟢 Low/Info | 6 | TS `any` smells, dead `admin-service.ts`, redundant index, `imageType` free string, etc. |

---

## 1. 🔴 CRITICAL — Middleware is non-functional (no edge auth gate)

**Files:** `proxy.ts` (root), `lib/supabase/proxy.ts`.

Next.js only loads middleware from a file named **`middleware.ts`** (or `.js`) at the project root or inside `src/`, and it must be exported as **default or as a named `middleware`**. This repo ships the logic in `proxy.ts` which:

1. is named `proxy.ts`, **not** `middleware.ts` → Next never imports it;
2. exports `export async function proxy(...)` — even if renamed, Next would not pick up a function named `proxy`.

```ts
// proxy.ts  — never executed by Next.js
export async function proxy(request: NextRequest) { ... }
export const config = { matcher: [ ... ] }
```

**Consequences:**
- The entire `updateSession()` route-protection chain **never runs**: no authentication redirect to `/login`, no guest‑only redirect, and **no email‑verification enforcement at the edge**.
- The Supabase session is **not refreshed on navigation** at the edge (the recommended `@supabase/ssr` pattern). `getUser()` inside server components still re‑validates the JWT per request, so *most* flows still work, but long-lived sessions won't be refreshed and defense‑in‑depth is gone.
- Protection now depends entirely on **scattered per‑resource checks**. These are decent (each data action re-checks `getUser()` + ownership), so confidential **data is not leaked**, but unauthenticated users can still load the *shell* of `/checkout`, `/orders`, `/address`, `/account` (e.g. `app/(site)/orders/page.tsx` is a client component that only fails gracefully when its data action is denied). That's a UX/abuse/info-disclosure gap, not a data breach — but it's exactly what the middleware was meant to prevent.

**Fix:** Rename `proxy.ts` → `middleware.ts` and export the handler as `export async function middleware(...)` (or `export default`). Verify `updateSession` is invoked. Add a smoke test that an unauthenticated request to `/checkout` 302‑redirects to `/login`.

---

## 2. 🟠 HIGH findings

### 2.1 No audit logging for privileged/admin operations
There is **no audit-log table** in the schema and no logging calls in `verify-payment.ts` or `clear-all-data.ts`. Two highly sensitive, irreversible, money/order-affecting admin actions (`verify-payment` approving/rejecting payment, `clearAllStoreData` wiping the store) leave **zero traceable record** of who did what and when. This is a compliance and incident-response gap.

**Fix:** Add a `SecurityAuditLog` model (actor `userId`, action, target, before/after, timestamp, request metadata) and write to it from admin mutations. Keep it append-only.

### 2.2 `clearAllStoreData` orphans Supabase Auth users and Storage blobs
`server/actions/admin/settings/clear-all-data.ts` deletes Prisma `User` rows where `role: 'CUSTOMER'`, but:
- It does **not** delete the corresponding **Supabase Auth** users → those accounts keep working, retain their email/PII in Auth, and on next login have **no Prisma `User` row** → `getCurrentUser()` returns `null` → they appear logged out / broken (see 2.3).
- It deletes `ProductImage` DB rows but **not the actual objects in Supabase Storage** → permanent orphaned blobs, storage cost, and (if the bucket is public) lingering public URLs.

**Fix:** Wrap deletion in a flow that (a) lists+removes Storage objects for each product image, and (b) deletes the Supabase Auth user (`supabaseAdmin.auth.admin.deleteUser`) for each Prisma customer inside the same operation/transaction where feasible, or document explicitly that "clear data" is a soft reset that preserves accounts.

### 2.3 Signup can create orphaned Auth accounts
`server/actions/auth/signup.ts` wraps the Prisma `upsert` (and `syncUserRoleToAuth`) in `try/catch` whose catch **only logs and continues**:
```ts
} catch (prismaError) {
  console.error('Prisma user sync error:', prismaError)
  // Continue with auth flow even if Prisma sync fails temporarily
}
```
If the DB is briefly unavailable, a Supabase Auth account is created but no Prisma `User` exists. Per 2.2/guards, `getCurrentUser()` then returns `null` for that user forever. The app has no reconciliation path (no "create Prisma user on first login" fallback in `guards.ts`).

**Fix:** On signup failure, roll back/soft-fail the Supabase user, **or** add a "ensure Prisma profile exists" step in `getCurrentUser()` (create row on first verified login). At minimum, alert/monitor these mismatches.

### 2.4 In-memory rate limiter is ineffective under serverless
`lib/security/rate-limiting.ts` keeps counters in a module-level `Map` (per process). On Vercel, each serverless instance / lambda has its own map, and instances are created/destroyed frequently → counters are **per-instance and reset on every cold start**. Login, order‑creation, upload, and password‑reset limits can be trivially bypassed by spreading requests, and provide little protection at scale.

**Fix:** Back the limiter with a shared store (Upstash Redis / Vercel KV / Supabase) using atomic increments, or rely on Supabase Auth's own throttling for auth endpoints and a provider-level WAF/rate rule for the rest.

---

## 3. 🟡 MEDIUM findings

### 3.1 No Content-Security-Policy / HSTS
`vercel.json` sets `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`, but there is **no `Content-Security-Policy`** and **no `Strict-Transport-Security` (HSTS)**. `next.config.ts` adds no security headers either (so in `next dev`/self-host they're absent). A baseline CSP is the primary defense against XSS/injection of third-party scripts (e.g. if any `dangerouslySetInnerHTML` or external script is ever introduced — today only `json-ld.tsx` uses it, and it's safe).

**Fix:** Add a strict CSP (default‑src 'self', script‑src nonce/hash, img‑src includes the Supabase host, connect‑src includes Supabase) and HSTS (`max-age=63072000; includeSubDomains; preload`) via `next.config.ts` `headers()` so it applies everywhere, not only on Vercel.

### 3.2 Prisma client not reused in production → connection churn
`lib/prisma.ts`:
```ts
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;   // cached on global only in non-prod
}
```
In production the client is **recreated every invocation** with a fresh `PrismaPg` pool. Under Vercel concurrency this exhausts Postgres connections and slows cold starts. The conventional pattern caches on `globalThis` in **all** environments.

**Fix:** Always assign `globalForPrisma.prisma = prisma` (guard against re-create, not against caching). Consider a connection limit on `PrismaPg` sized to the serverless pool.

### 3.3 Payment-proof URL handling is unverified
`app/api/uploads/payment-proof/route.ts` stores `imageUrl` on the `PaymentProof`, and `getOrderDetails` returns it with a telling comment:
```ts
imageUrl: proof.imageUrl, // Note: This would need signed URL generation for actual display
```
The `payment-proofs` bucket is **private** (per the RLS migration). If `imageUrl` is a raw public Supabase URL, private objects either won't load or — worse — if the app ever constructs a non‑signed public URL, they'd leak. Display must use **signed URLs** generated server-side, and the stored value should not be a directly-shareable public link.

**Fix:** Generate short-lived signed URLs at read time (e.g. `supabaseAdmin.storage.from('payment-proofs').createSignedUrl(path, 60)`) and never persist/expose public proof URLs.

### 3.4 Inconsistent page-level auth (masked by the broken middleware)
Several protected pages have no layout-level `getCurrentUser()`+`redirect` and rely only on data actions denying unauthenticated calls (`app/(site)/orders`, `/checkout`). This is acceptable *given* working middleware, but with the middleware dead (§1) it means unauthenticated users can render those shells. Account/cart/wishlist/address layouts do self-protect, so it's inconsistent.

**Fix:** Add a shared `requireUser()`/`requireAdmin()` helper and call it in a layout for each protected segment, as a belt-and-suspenders layer beneath the (fixed) middleware.

### 3.5 Stub API routes are live dead surface
`app/api/uploads/route.ts` and `app/api/payments/route.ts` return `200 {message:'…not implemented yet'}`. Not exploitable, but they advertise unfinished payment/webhook surface. When `/api/payments` (webhook) is built it **must** authenticate (signature or `CRON_SECRET`) — there's currently no such guard planned.

**Fix:** Delete the stubs now, or implement them with auth before exposing.

---

## 4. 🟢 LOW / INFO

1. **TypeScript hygiene (real, not sandbox artifacts):** `npx tsc --noEmit` reports `implicitly any` params in `admin/customers/page.tsx`, `address/[id]/page.tsx`, `checkout/page.tsx`, `wishlist/page.tsx`, `search-dialog.tsx` (`ProductWithDetails[]` not assignable to `SearchResult[]`), `payment-proof/route.ts`, `prisma-safety.ts`, and `admin-service.ts`. Some are caused by the missing generated Prisma client (network-blocked here), but the `implicitly any` and `search-dialog` type mismatch are genuine code smells. Add `strict`/`noImplicitAny` enforcement and fix.
2. **Dead code:** `lib/services/admin-service.ts` is unused (admin actions call Prisma directly) and carries implicit-any errors → delete it.
3. **Redundant index:** `Order` has `@@index([id])` — `id` is the PK and already indexed; remove.
4. **`ProductImage.imageType` is a free `String`** (not an enum). A typo ("gallery"/"main"/"variant") creates untyped images that queries by `imageType:'main'` will miss. Consider a Postgres enum or a Zod-validated literal.
5. **`getAppUrl()` fallback** hardcodes localhost/prod URLs — fine, but ensure `NEXT_PUBLIC_APP_URL` is set in all environments (used for verification-link `redirectTo`).
6. **Secrets hygiene is good:** `.env*` is gitignored; `lib/env` files are committed config only; no secrets in repo. `t3-env` validates `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_SERVICE_ROLE_KEY`, optional `SMTP_*`, `CRON_SECRET` (min 32 chars when set).

---

## 5. What's done well (keep it)

- ✅ **Auth uses `getUser()`, never `getSession()`** everywhere (verified JWT, not client-asserted session) — in `guards.ts`, `getOrderDetails`, `updateAddress`, `uploadProductImage`, etc.
- ✅ **Zod validation on every server action**; generic error messages on auth (no user enumeration; `forgot-password` is generic).
- ✅ **Ownership scoping** on orders/addresses (`userId` predicate) prevents IDOR.
- ✅ **Order creation** is transactional with idempotency key + advisory lock, user/variant row locks, conditional stock decrement, server-side total recompute vs `expectedTotal`, payment-method country/config checks, and full address/item/recipient snapshots.
- ✅ **Inventory reservation** uses conditional updates + a cron sweep (`release-expired-inventory`, protected by `CRON_SECRET`, 503 if unconfigured, 250/batch) → race-resistant, no oversell.
- ✅ **Supabase Storage RLS** is genuinely strong: `SECURITY DEFINER` helpers, restrictive guard policies, owner-folder scoping for avatars (`avatars/{uid}/…`), append-only payment-proof storage (`orders/{orderId}/payment-proof/…`), admin-only product writes.
- ✅ **Admin protection** via both `(admin)/layout.tsx` server redirect and per-action `role === 'ADMIN'` checks.
- ✅ **Pure-logic unit tests pass** for stock allocation, reservation policy, payment policy, order snapshots, profile/account-deletion policy, and email delivery.

---

## 6. Prioritized remediation plan

| # | Priority | Action |
|---|----------|--------|
| 1 | 🔴 Now | Rename `proxy.ts` → `middleware.ts`, export handler as `middleware`/default; verify edge auth + email-verification enforcement work end-to-end. |
| 2 | 🟠 Now | Add audit-logging for `verify-payment` and `clearAllStoreData`. |
| 3 | 🟠 Now | Make `clearAllStoreData` delete Supabase Auth users + Storage blobs (or document as soft reset). |
| 4 | 🟠 Now | Fix signup orphan path: rollback Auth user on Prisma failure **or** auto-provision Prisma profile on first login in `getCurrentUser()`. |
| 5 | 🟠 Now | Move rate limiter to a shared store (Upstash/Redis/Supabase). |
| 6 | 🟡 Soon | Add CSP + HSTS via `next.config.ts` headers. |
| 7 | 🟡 Soon | Always cache Prisma client on `globalThis`; size `PrismaPg` pool. |
| 8 | 🟡 Soon | Serve payment-proof images via signed URLs; never persist public proof URLs. |
| 9 | 🟡 Soon | Add `requireUser`/`requireAdmin` layout guards; delete stub `/api/payments` & `/api/uploads` or implement with auth. |
| 10 | 🟢 Backlog | Fix TS `any`/type mismatches; delete `admin-service.ts`; drop redundant `Order.id` index; make `imageType` an enum/literal. |

---

## 7. Verification commands to run in CI (once network/DB available)

```bash
npm run lint
npx tsc --noEmit
npx prisma generate && npx prisma validate
npm test                       # full suite (needs DB + generated client)
# Manual:
# - unauthenticated GET /checkout → expect 307 to /login
# - unverified email → expect redirect to /verify-email
# - POST /api/cron/release-expired-inventory without CRON_SECRET → 401
# - GET /api/uploads/payment-proof (private) → forbidden without owner/admin
```
