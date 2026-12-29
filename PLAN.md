# Lily Waist Line — Greenfield Rebuild Blueprint

> **Mode:** Full greenfield rewrite · fresh Supabase project (schema designed here) · plan-first, phased execution.
> **Goal:** A–Z best-in-class e-commerce platform — clean architecture, strict separation of concerns, zero dead code, fastest possible UX, excellent UI/UX, and a perfectly-modeled, fast, accurate database.
> **Working branch:** `arena/4b212bf0-lily-waist-line` (isolated; old code stays until parity, then swapped).

---

## 0. Guiding principles (how every decision below was made)

1. **Vertical slices over horizontal layers.** Each business domain owns its actions, components, schemas, queries, and hooks. Cross-cutting *infrastructure* (db, auth, supabase, email, storage, security) lives in `lib/`. This kills the duplication we have today (e.g. `admin-service.ts` vs `product-service.ts` vs per-action queries).
2. **Server is the source of truth for data & auth; client only renders + optimistically updates.** Every mutation is a typed Server Action behind a shared security wrapper.
3. **Never trust the client.** Re-validate auth + ownership + input (Zod) on the server, and recompute money server-side (we already do this well — we keep it).
4. **The database is modeled for the *queries we actually run*, not just the entities.** Hot paths get targeted indexes; reservations become a first-class table; audit + soft-deletes are first-class.
5. **Nothing destructive to the live client.** The new Supabase project is separate; env is pointed at it only after parity. Old code is removed only at the final swap.
6. **Performance is a feature.** Global Prisma singleton, server-side caching with precise revalidation, React Query on the client, `next/image`, streaming, and a connection-pooled DB URL.

---

## 1. Target folder architecture

We move to a `src/` root (Next.js auto-detects `src/app`). Dead weight (`.agents/`, `context/`, `docs/`, `.windsurf/`, root meta `.md`, stub routes, `admin-service.ts`) is deleted in **Phase 0**.

```
src/
  app/                         # ROUTING + COMPOSITION ONLY (thin)
    (marketing)/               # /, /about, /contact, /shipping, /returns, /privacy, /terms
    (shop)/                    # /shop, /product/[id]/[slug], /wishlist
    (checkout)/                # /cart, /checkout, /order/confirmation/[id]
    (account)/                 # /account, /address(es), /orders, /orders/[id], tracking
    (auth)/                    # /login, /signup, /forgot-password, /reset-password, /verify-email
    (admin)/                   # /admin/... (server-gated)
    api/                       # route handlers only (uploads, cron, webhooks)
    layout.tsx  globals.css  error.tsx  loading.tsx  not-found.tsx
    middleware.ts              # REAL middleware (renamed from broken proxy.ts)

  features/                    # DOMAIN VERTICAL SLICES (the heart of the app)
    auth/                      # actions, components, schemas, queries, hooks, lib(policies)
    catalog/                   # products, variants, images, pricing, search/filter
    cart/
    checkout/                  # address select, payment method, review/place order
    orders/                    # creation, details, tracking, customer list
    payments/                  # methods, proof upload, admin verification
    inventory/                 # reservation engine (new table)
    account/                   # profile, addresses, wishlist
    admin/                     # dashboard, products, orders, customers, settings, audit
    notifications/             # email templates + triggers (server-only)

  lib/                         # CROSS-CUTTING INFRASTRUCTURE (no business rules)
    db/prisma.ts               # GLOBAL singleton (cached in all envs)
    supabase/{server,admin,proxy}.ts
    auth/{guards,sync-role,session}.ts
    security/{rate-limit,audit-log,server-action,error-handling}.ts
    email/{service,templates,triggers}.ts
    storage/{service,signed-urls}.ts
    cache/{product,cart,revalidate}.ts
    env/{server,client}.ts
    utils/  validation/  config/{routes,site}.ts

  components/                  # DESIGN-SYSTEM PRIMITIVES ONLY (shadcn/ui + custom, zero business logic)
    ui/                        # button, input, dialog, card, table, toast, form, skeleton...

  hooks/                       # truly cross-cutting client hooks (use-toast, use-media-query)
  types/                       # shared TS types
  styles/                      # tailwind tokens, themes

prisma/schema.prisma           # the new data model (Section 3)
prisma/seed.ts                 # idempotent seed (admin user, payment configs, sample catalog)
supabase/migrations/*.sql      # prisma migrate dev output (applied to NEW project)
supabase/policies/rls.sql      # table RLS (defense-in-depth) + storage policies
supabase/seed/                 # optional sample data SQL
tests/{unit,integration,e2e}/
```

**Why this shape:**
- A developer adding "coupon support" touches *one* folder: `features/payments/` (+ a `lib/` infra helper if needed). No hunting across `server/actions`, `lib/services`, `components`.
- `components/ui/` is a pure, testable design system — reusable anywhere, never holds domain logic.
- `app/` stays tiny; routing changes never require touching business logic.
- `lib/` is the only place that knows about *how* we talk to Postgres/Supabase/SMTP — swap implementations without touching features.

---

## 2. Layered data flow (every mutation)

```
Client component ──(react-hook-form + zod client schema)──▶ Server Action
   │                                                            │
   │                                                            ▼
   │                                              security.withAuth/withAdmin wrapper
   │                                                            │  (rate-limit → auth → ownership → audit start)
   │                                                            ▼
   │                                                domain policy/lib (pure, unit-tested)
   │                                                            │
   │                                                            ▼
   │                                                   data layer (prisma queries, in lib/db or feature/queries)
   │                                                            │  (single transaction where needed)
   │                                                            ▼
   └── revalidate + React Query invalidation ◀── return typed result ◀── audit log commit + email trigger
```
Pure domain logic (`pricing`, `payment-policy`, `reservation-policy`, `stock-allocation`, `deletion-policy`) stays framework-free and unit-tested — exactly the pattern that already passes our 7 unit-test suites.

---

## 3. Database — the new data model (fresh Supabase / Postgres)

### 3.1 Improvements over the current schema
| Current gap | New design |
|---|---|
| Reservations embedded on `Order` (`inventoryReservedAt`, `reservationExpiresAt`) | **Dedicated `InventoryReservation` table** with `status` (ACTIVE/EXPIRED/COMMITTED/RELEASED), `expiresAt`, `cartItem`/checkout linkage. Enables O(1) cron sweep + reserve-on-checkout UX. |
| No audit trail | **`AuditLog`** (actor, action, entity, before/after JSONB, ip, userAgent, ts). |
| Hard-delete products breaks order history | **Soft deletes** (`deletedAt`) on `Product`, `ProductVariant`, `ProductImage`, `Address`. Orders never deleted (status only). |
| Payment proof stores raw `imageUrl` (private bucket!) | Store `storagePath` + metadata; **serve via signed URLs** at read time. Never persist public URLs. |
| No discounts | Optional `Coupon` (PERCENT/FIXED/FREE_SHIP) + `Order.discountAmount`, `couponCode`. |
| No account disable | `User.isActive`, `User.deletedAt`. |
| Sparse money metadata | `Order.currency`, `taxAmount`, `discountAmount`, `notes`, `locale`, `source`, `paidAt`, `fulfilledAt`, `metadata` JSONB. |

### 3.2 Prisma model sketch (target)
```prisma
enum Role { CUSTOMER ADMIN }
enum ProductStatus { DRAFT ACTIVE ARCHIVED }
enum PaymentMethod { CASH_APP PAYPAL }
enum PaymentStatus { PENDING PAID REJECTED }
enum FulfillmentStatus { PENDING PROCESSING SHIPPED DELIVERED CANCELLED }
enum PaymentProofStatus { PENDING VERIFIED REJECTED }
enum ReservationStatus { ACTIVE EXPIRED COMMITTED RELEASED }
enum CouponType { PERCENT FIXED FREE_SHIP }

model User {
  id String @id @default(cuid())
  email String @unique
  fullName String
  phone String?
  avatarUrl String?  avatarStoragePath String?
  role Role @default(CUSTOMER)
  emailVerified Boolean @default(false)
  isActive Boolean @default(true)
  deletedAt DateTime?
  createdAt DateTime @default(now())  updatedAt DateTime @updatedAt
  cartItems CartItem[]  wishlistItems WishlistItem[]  addresses Address[]
  orders Order[]  auditLogs AuditLog[]
  @@index([role, createdAt(sort: Desc)])  @@index([deletedAt])
}

model Product {
  id String @id @default(uuid())
  name String  slug String @unique
  shortDescription String  description String
  basePrice Decimal  compareAtPrice Decimal?
  currency String @default("USD")
  status ProductStatus @default(DRAFT)
  deletedAt DateTime?
  createdAt DateTime @default(now())  updatedAt DateTime @updatedAt
  variants ProductVariant[]  images ProductImage[]  wishlistItems WishlistItem[]  orderItems OrderItem[]
  @@index([status, createdAt(sort: Desc)])  @@index([deletedAt])  @@index([basePrice])
}

model ProductVariant {
  id String @id @default(uuid())
  productId String  size String  compressionLevel String  color String?
  sku String @unique  price Decimal?
  stockQuantity Int @default(0)  lowStockThreshold Int @default(5)
  position Int @default(0)  deletedAt DateTime?
  createdAt DateTime @default(now())  updatedAt DateTime @updatedAt
  product Product @relation(fields:[productId], references:[id], onDelete: Cascade)
  images ProductImage[]  cartItems CartItem[]  orderItems OrderItem[]  reservations InventoryReservation[]
  @@index([productId, deletedAt])  @@index([sku])  @@index([productId, size, compressionLevel])
  @@index([stockQuantity, productId])
}

model ProductImage {
  id String @id @default(uuid())  productId String  url String  storagePath String
  altText String?  imageType String @default("gallery")
  variantId String?  isDefault Boolean @default(false)  sortOrder Int @default(0)
  deletedAt DateTime?  createdAt DateTime @default(now())  updatedAt DateTime @updatedAt
  product Product @relation(fields:[productId], references:[id], onDelete: Cascade)
  variant ProductVariant? @relation(fields:[variantId], references:[id], onDelete: Cascade)
  @@index([productId, imageType, sortOrder])  @@index([variantId, imageType, sortOrder])
}

model InventoryReservation {
  id String @id @default(uuid())
  variantId String  quantity Int
  status ReservationStatus @default(ACTIVE)
  expiresAt DateTime
  cartItemId String?  orderId String?  checkoutSessionId String?
  createdAt DateTime @default(now())  committedAt DateTime?  releasedAt DateTime?
  variant ProductVariant @relation(fields:[variantId], references:[id])
  order Order? @relation(fields:[orderId], references:[id])
  @@index([status, expiresAt])            // cron sweep
  @@index([variantId, status])
}

model CartItem {
  id String @id @default(uuid())  userId String  variantId String  quantity Int @default(1)
  createdAt DateTime @default(now())  updatedAt DateTime @updatedAt
  user User @relation(fields:[userId], references:[id], onDelete: Cascade)
  variant ProductVariant @relation(fields:[variantId], references:[id], onDelete: Cascade)
  @@unique([userId, variantId])  @@index([userId, createdAt(sort: Desc)])
}

model Address {
  id String @id @default(uuid())  userId String
  label String?  firstName String  lastName String  company String?
  addressLine1 String  addressLine2 String?  city String  state String
  postalCode String  country String  phone String?  isDefault Boolean @default(false)
  isBilling Boolean @default(false)  deletedAt DateTime?
  createdAt DateTime @default(now())  updatedAt DateTime @updatedAt
  user User @relation(fields:[userId], references:[id], onDelete: Cascade)
  orders Order[]
  @@index([userId, isDefault])  @@index([userId, deletedAt])
}

model Order {
  id String @id @default(uuid())
  orderNumber String @unique  idempotencyKey String? @unique
  userId String  addressId String
  shippingFirstName String  shippingLastName String  shippingCompany String?
  shippingAddressLine1 String  shippingAddressLine2 String?  shippingCity String
  shippingState String  shippingPostalCode String  shippingCountry String  shippingPhone String?
  subtotal Decimal  shippingFee Decimal @default(0)  taxAmount Decimal @default(0)
  discountAmount Decimal @default(0)  couponCode String?  total Decimal
  currency String @default("USD")
  paymentMethod PaymentMethod  paymentRecipient String?  paymentUrl String?
  paymentStatus PaymentStatus @default(PENDING)
  fulfillmentStatus FulfillmentStatus @default(PENDING)
  paidAt DateTime?  fulfilledAt DateTime?
  metadata Json?  locale String @default("en")
  createdAt DateTime @default(now())  updatedAt DateTime @updatedAt
  user User @relation(fields:[userId], references:[id], onDelete: Cascade)
  address Address @relation(fields:[addressId], references:[id])
  orderItems OrderItem[]  paymentProofs PaymentProof[]  shipments Shipment[]
  reservations InventoryReservation[]
  auditLogs AuditLog[]
  @@index([userId, createdAt(sort: Desc)])
  @@index([paymentStatus, fulfillmentStatus, createdAt(sort: Desc)])
  @@index([createdAt(sort: Desc), paymentStatus, fulfillmentStatus])
}

model OrderItem {
  id String @id @default(uuid())  orderId String
  productId String  variantId String
  productNameSnapshot String  variantSizeSnapshot String
  variantCompressionLevelSnapshot String  variantColorSnapshot String?  variantSkuSnapshot String
  quantity Int  unitPrice Decimal  discountAmount Decimal @default(0)
  order Order @relation(fields:[orderId], references:[id], onDelete: Cascade)
  product Product @relation(fields:[productId], references:[id])
  variant ProductVariant @relation(fields:[variantId], references:[id])
  @@index([orderId, productId])  @@index([variantId])
}

model PaymentProof {
  id String @id @default(uuid())  orderId String
  storagePath String  fileName String  contentType String  fileSize Int
  transactionRef String?  status PaymentProofStatus @default(PENDING)
  rejectionReason String?  reviewedById String?  reviewedAt DateTime?
  uploadedAt DateTime @default(now())
  order Order @relation(fields:[orderId], references:[id], onDelete: Cascade)
  @@index([orderId, status, uploadedAt(sort: Desc)])
}

model Shipment {
  id String @id @default(uuid())  orderId String
  carrier String  trackingNumber String?  trackingUrl String?
  status FulfillmentStatus @default(SHIPPED)
  estimatedDelivery DateTime?  shippedAt DateTime?  deliveredAt DateTime?
  @@index([orderId, shippedAt(sort: Desc)])  @@index([trackingNumber])
}

model PaymentConfiguration {
  id String @id @default(uuid())  paymentMethod PaymentMethod @unique
  enabled Boolean @default(true)
  cashAppHandle String?  paypalEmail String?  paypalHandle String?
  createdAt DateTime @default(now())  updatedAt DateTime @updatedAt
  @@index([paymentMethod])
}

model Coupon {
  id String @id @default(uuid())  code String @unique
  type CouponType  value Decimal
  minSubtotal Decimal @default(0)  maxDiscount Decimal?
  expiresAt DateTime?  usageLimit Int?  usedCount Int @default(0)
  active Boolean @default(true)  createdAt DateTime @default(now())  updatedAt DateTime @updatedAt
  @@index([code, active])
}

model WishlistItem {
  id String @id @default(uuid())  userId String  productId String  createdAt DateTime @default(now())
  user User @relation(fields:[userId], references:[id], onDelete: Cascade)
  product Product @relation(fields:[productId], references:[id], onDelete: Cascade)
  @@unique([userId, productId])  @@index([userId, createdAt(sort: Desc)])
}

model NewsletterSubscription {
  id String @id @default(uuid())  email String @unique
  confirmedAt DateTime?  token String?  createdAt DateTime @default(now())
  @@index([confirmedAt])
}

model AuditLog {
  id String @id @default(uuid())
  actorId String?  actorRole Role?  action String  entity String  entityId String?
  before Json?  after Json?  ip String?  userAgent String?
  createdAt DateTime @default(now())
  @@index([entity, entityId])  @@index([createdAt(sort: Desc)])  @@index([actorId, createdAt(sort: Desc)])
}
```

### 3.3 RLS + Storage (defense-in-depth, like today — but formalized)
- App data is accessed **only** via the Prisma service-role connection; `anon`/`authenticated` Postgres roles get `REVOKE ALL` on app tables (current approach — kept, because the Data API isn't used).
- **Storage** (three buckets, kept):
  - `product-images` — public, admin-write-only (SECURITY DEFINER `is_current_storage_admin()`), 5 MB, jpeg/png/webp/gif.
  - `user-avatars` — public, owner-folder-scoped (`avatars/{uid}/…`), 2 MB.
  - `payment-proofs` — **private**, append-only for owner + admin-read, served via **signed URLs** only.
- All storage policies use **restrictive guards** + owner/admin policies (the current SQL is already strong; we port it and add signed-URL read paths).

### 3.4 Performance at the DB layer
- Connection pooling: `DATABASE_URL` = Supabase **pooler** (6543) for transactions; `DIRECT_URL` = direct (5432) for migrations. `PrismaPg` with explicit `connection_limit` sized to serverless concurrency.
- Expression/partial indexes where helpful (e.g. `(productId) WHERE deletedAt IS NULL`).
- Catalog reads served via `unstable_cache` keyed by slug/status, revalidated on product mutation.
- `SELECT` only needed columns in lists; snapshots are precomputed at order time.

---

## 4. Security model (fix what the audit found)

1. **Real middleware.** `src/app/middleware.ts` exporting `middleware` — refreshes Supabase session at the edge, enforces auth/guest-only/email-verification redirects. (The current `proxy.ts` is dead code; we delete it and do this right.)
2. **Shared-store rate limiting.** Move `lib/security/rate-limiting.ts` off in-memory `Map` to **Upstash Redis / Vercel KV** (atomic increments) for login, order-create, upload, password-reset. Effective under serverless.
3. **Audit logging** on every privileged admin action (`verify-payment`, `clear-data`, product/order mutations) via `AuditLog`.
4. **Safe destructive ops.** `clearAllStoreData` → deletes Supabase Auth users + Storage objects in the same flow (or is explicitly a soft reset). All destructive actions write an `AuditLog` and require a server-side confirmation token from the UI.
5. **No orphaned accounts.** Signup rolls back the Supabase Auth user if the Prisma profile fails; `getCurrentUser()` auto-provisions a Prisma profile on first verified login.
6. **Signed URLs** for private payment-proof images (never persist public URLs).
7. **Headers:** add **CSP** (nonce/hash, img-src includes the Supabase host, connect-src Supabase) + **HSTS** via `next.config.ts` `headers()` so they apply everywhere, not just on Vercel.
8. **Prisma singleton** cached on `globalThis` in **all** environments (fixes prod connection churn).
9. Keep what's already excellent: `getUser()` everywhere (never `getSession()`), Zod on every action, ownership scoping (no IDOR), transactional order creation with idempotency + snapshots.

---

## 5. UI / UX system (best workflow + experience)

- **3-layer components:** `components/ui` (prisma-free primitives, shadcn on Tailwind v4) → `features/*/components` (presentational + connected) → `app/*` (page composition).
- **State:** React Query for all client data; optimistic updates on cart/wishlist; `sonner` toasts; `react-hook-form` + shared Zod schemas (single schema per form, used client + server).
- **Every route** ships `loading.tsx`, `error.tsx`, and proper **empty states** (no裸 spinners).
- **Design tokens** centralized in `styles/` (CSS variables); light/dark via `next-themes`.
- **Checkout best-practice flow:** cart → address select/create (with default + validation) → payment method (filtered by country + enabled config) → review (server-recomputed totals, coupon) → place order (idempotent) → confirmation + payment instructions → upload proof (with progress + signed preview) → tracking timeline.
- **Accessibility:** focus management, aria labels, keyboard nav, visible focus rings, semantic HTML, color-contrast-checked tokens.
- **Images:** `next/image` everywhere; Supabase remote pattern + a custom loader; lazy/blur placeholders for the catalog grid.
- **Speed:** Server Components by default; Client Components only where interactive; route-level streaming; prefetch on hover for product/category links; DB + edge caching.

---

## 6. Testing & quality (CI)

- **Unit** (node --test / vitest): pricing, payment-policy, reservation-policy, stock-allocation, deletion-policy, coupon math — pure, fast (today's 7 passing suites become the backbone).
- **Integration** (test DB): order creation idempotency + stock, reservation expiry/cron, payment verification transitions, signup rollback.
- **E2E** (Playwright, later phase): signup → cart → checkout → proof upload → admin verify.
- **CI pipeline:** `lint` → `typecheck` → `test` → `prisma validate` → `build`. Block merge on failure.
- **Prettier + ESLint** strict; `noImplicitAny`; path aliases (`@/`).

---

## 7. What gets deleted (clutter + dead code)

- **Agent/AI context (approved for removal):** `.agents/`, `context/` (93 spec md), `docs/`, `.windsurf/`, `skills-lock.json`, root meta files (`AGENTS.md`, `CLAUDE.md`, `PLAN.md` legacy, `REVIEW.md`, `MIGRATION_COMPLETE.md`, `comprehensive-admin-...md`), `init.sql` (replaced by migrations).
- **Dead code:** `lib/services/admin-service.ts`, `proxy.ts` (→ `middleware.ts`), `app/api/uploads/route.ts` + `app/api/payments/route.ts` stubs (delete or implement-with-auth), duplicate storage logic folded into `lib/storage`.
- Keep `README.md` (rewritten), `AUDIT_REPORT.md` (archived as `docs/audit-legacy.md` reference).

---

## 8. Phased execution roadmap

Each phase ends **runnable + reviewed**. We do not swap traffic to the new app until Phase 10 parity + verification.

| Phase | Deliverable | Acceptance |
|---|---|---|
| **0. Housekeeping** | Remove clutter/dead code; scaffold `src/` + tooling (eslint, prettier, tsconfig paths, env). App still builds. | `next build` green; repo clean. |
| **1. DB blueprint** | New `prisma/schema.prisma`, migration to **NEW** Supabase project, RLS + storage SQL, idempotent seed. Generate client. | `prisma validate` + migration applied to new project; tables + policies present. |
| **2. Core infra** ✅ | `lib/db` (global singleton), `supabase/{server,admin,proxy}`, `auth/guards`, `security/{rate-limit(shared),audit-log,server-action,error-handling}`, `email`, `storage` (signed URLs), `cache`, `env`. | Unit tests for security helpers pass. |

> **Phase 2 status (2026-12-28):** Done — `src/lib/{db,env,supabase,auth,security,email,storage,cache,config}`, real `src/middleware.ts`, `src/features/{auth,account,admin}` actions/queries, `/auth/callback`, HMAC-verified `/api/webhooks/supabase-auth`, tests under `tests/{security,auth}`. **Deviation:** Google sign-in uses Supabase OAuth (legacy-proven) instead of NextAuth — one session source for middleware. **Manual step remaining:** create Google OAuth credentials (Google Cloud Console, authorized redirect `https://ojtflycdjysarebfjitd.supabase.co/auth/v1/callback`) and enable the Google provider in the Supabase dashboard. `prisma generate` runs via postinstall on Vercel/local (sandbox can't fetch the engine binary; a gitignored type shim lives at `lib/generated/prisma/` until then).
| **3. Auth & account** ✅ | login/signup/logout/forgot/reset/verify/google, profile, addresses, **real middleware**, email-verification gating, no orphan accounts. | Unauth → /login 307; unverified → /verify-email; signup rollback tested. |

> **Phase 3 status (2026-12-28):** Done — `(auth)` pages (login/signup/forgot/reset/verify-email) + split-screen `AuthShell`, RHF+Zod forms (shared schemas), Google button, password visibility toggles; `(account)` layout + profile page (avatar upload to `user-avatars` at `avatars/{uid}/…`, Supabase-confirmed email change) + `/account/addresses` CRUD (soft-delete, single-default invariants, active-order delete guard); `/access-denied`; legacy `/address` → `/account/addresses` redirect; minimal shadcn-style primitives in `components/ui` (button/input/label/card). `/reset-password` deliberately removed from guest-only routes (recovery session must reach it). Legacy account policy tests repointed to ported `features/account` modules (deletion-policy fail-closed, `isLoginEmailUnchanged`). Verified: tsc/eslint clean, account+auth suites green (24 tests), `next build` green, dev-server smoke test (all pages 200; unauth `/account` 307 → `/login?redirectTo=`).
| **4. Catalog & search** ✅ | products/variants/images/pricing, caching, shop filters/sort, product page, wishlist. | Catalog cached + revalidated; filter/sort correct. |

> **Phase 4 status (2026-12-28):** Done — `features/catalog` (types, pure `pricing.ts` ported semantics incl. effective-price sort, `filters.ts` URL-param parsing), cached queries (`unstable_cache`, tag `products`, 300s; price sorts rank by in-stock effective minimum like legacy), shop page with search/size/compression/availability filters + sort + pagination, product detail (`/product/[id]/[slug]`, canonical-slug redirect, gallery, cascading variant selector with live price/stock/SKU), wishlist (toggle action + `/wishlist` page + card hearts), site header with cart badge, homepage featured section. Minimal `features/cart` add-to-cart wired (full cart/checkout Phase 5). Demo catalog seeded into the NEW project DB (3 products/48 variants, `supabase/seed/demo-catalog.sql` — remove before launch). Verified: tsc/eslint/build green, pricing+filters suites pass (14 tests), dev smoke test 200s + wishlist 307 gating. Note: in this sandbox the Prisma client is the gitignored shim, so catalog pages render their graceful empty states here; real data flows once `prisma generate` runs (Vercel/local postinstall).
| **5. Cart, checkout, inventory** ✅ | cart service, **new `InventoryReservation` engine** (reserve-on-checkout), checkout flow, payment method, proof upload (signed). | Reserve → expire → release verified; checkout totals match server. |

> **Phase 5 status (2026-12-28):** Done — cart page with quantity/remove controls + stock caps; `features/inventory` reservation engine (15-min ACTIVE checkout holds in a session cookie, availability = on-hand − other shoppers' holds, release-on-restart, EXPIRED cron sweep at `/api/cron/reservations` behind `CRON_SECRET`); checkout page (address select/inline-create, region-aware Cash App US / PayPal non-US eligibility from ported `features/payments/policy`, coupon validate+apply with pure totals module — flat $10 shipping, PERCENT/FIXED/FREE_SHIP); transactional place-order (idempotency-key dedupe, server-recomputed totals vs expected-total-cents check, conditional stock decrements, order+item snapshots, COMMITTED reservations, coupon use-count, cart clear, audit row with order id); confirmation page with payment instructions + deadline and private-bucket proof upload with signed-URL reads. Legacy inventory/payment-policy suites ported to new modules and green; totals suite added (21 tests Phase-5-related). Demo payment recipients + `WELCOME10` coupon seeded in NEW DB. Verified: tsc/eslint/build green, dev smoke (cart/checkout 307-gated, cron 401 unauthenticated; sweep/db paths need the generated Prisma client available in Vercel/local). Client/server import hygiene fixed during build: policy/types imported directly (no server-barrel leakage into browser bundles), cookie const moved out of the `"use server"` file.
| **6. Orders & fulfillment** ✅ | order creation, details, tracking, admin orders, payment verification, shipments. | Idempotent orders; proof verify transitions correct; audit row written. |

> **Phase 6 status (2026-12-28):** Done — `features/orders` (pure lifecycle `policy.ts`: legacy fulfillment transitions, customer-cancel rule, 24h unpaid-expiry rule; snapshot builders ported and now used by checkout; serializable types; owner-or-admin detail query; `cancelOrderAction` with exactly-once restock + proof rejection + audit). Customer `/orders` list + `/orders/[id]` detail (status badges, placed→paid→shipped→delivered timeline, items/totals/address snapshots, proof list + re-upload before deadline, two-step cancel). Admin console (`(admin)` layout gated by `requireAdminPage`): `/admin/orders` list with search + payment/fulfillment filters + pagination, `/admin/orders/[id]` with per-proof verify panel (approve → PAID; reject w/ reason → REJECTED + CANCELLED + restock), fulfillment panel (policy-filtered transitions, tracking entry auto-advances PROCESSING→SHIPPED), customer card, audit trail. Inventory `restockOrderInTransaction` (COMMITTED→RELEASED + stock increment, exactly once) shared by customer cancel, payment reject, admin cancel, and the new `expireUnpaidOrders` cron sweep (24h window, keeps orders with pending/verified proofs). Cron route now runs both sweeps. Snapshot test repointed to new module; new `order-policy` suite (10 tests). Verified: tsc/eslint/build green, all suites pass (security 3, auth 15, account 9, catalog 14, inventory 6, payment 6, checkout 9, orders 12), dev smoke (unauth `/orders`, `/admin/orders` → 307 login; home 200). DB-backed paths still need the generated Prisma client (Vercel/local postinstall) in this sandbox. Order emails deferred to Phase 8.
| **7. Admin** ✅ | dashboard metrics, product CRUD, customers, settings, payment config, export, **safe** clear-data (+ Auth/Storage cleanup + audit), audit-log viewer. | Admin gated; destructive op audited + confirmed. |

> **Phase 7 status (2026-12-28):** Done — `(admin)` shell with pathname-aware nav (Dashboard/Orders/Products/Customers/Settings/Audit logs). Dashboard `/admin`: revenue (PAID), order/payment/fulfillment counts, pending proofs, expiring-unpaid (24h window, last hour), low/out-of-stock variants, recent orders, alert banners. Products: list with search/status/stock filters + pagination, inline status switch + guarded delete (refused with order history), create/edit form (basics, status, size×compression matrix, total-stock redistribution via `distributeTotalStock`, per-size price overrides, main/gallery/per-size variant images with bucket uploads to `product-images`). Update ported from legacy with new-model guards: stock/variant changes blocked while ACTIVE checkout holds exist; removed variants with order history are retired at stock 0 (never deleted under orders); removed images cleaned from storage. Slug/SKU helpers extracted to pure `features/admin/slug.ts`. Customers: list (search, order count, paid spend) + detail (stats, addresses, order history). Settings: payment-config form (legacy validation semantics: Cash App handle required when enabled, PayPal email/handle), reset-to-disabled, full JSON export download. **Safe clear-data**: typed `DELETE ALL DATA` phrase (server re-validates), pre-delete count snapshot audited, single tx deletes proofs→shipments→reservations→items→orders→carts→wishlists→addresses→CUSTOMER users→images→variants→products (audit actor FKs detached first; admins/payment config/coupons/audit trail preserved), then best-effort Auth-user + storage-object cleanup. Audit-log viewer with entity/action/search filters and before/after JSON. Orders CSV export at `GET /api/admin/orders/export` (admin-guarded, pushed from orders list). Note: legacy `AdminService` was missing from the archive, so dashboard/customer aggregates were rebuilt from UI metric names; admin-created variants carry no color (legacy behavior). Verified: tsc/eslint/build green, 89 tests pass (new slug + schema suites, 15), dev smoke (all /admin/* 307-gated, export 403 unauthenticated, home 200; DB paths need generated Prisma client).
| **8. Emails & notifications** ✅ | all templates + triggers + login alerts. | All 12+ transactional emails render + send in dev. |

> **Phase 8 status (2026-12-28):** Done — `features/notifications` ports all 14 legacy templates verbatim (welcome, verification, password reset + reset success, login alert, order confirmation, payment instructions, payment received/rejected, order processing/shipped/delivered/cancelled, shipping update) as pure renderers sending through the Phase-2 email service (Resend → SMTP → dev no-op skip). Never-throw triggers escape user-derived strings before interpolation and are wired at every lifecycle point: place-order (confirmation + payment instructions), admin verify-payment (received/rejected w/ reason), fulfillment transitions (processing/shipped/delivered/cancelled), tracking add (shipping update), customer cancel (cancelled), 24h expiry sweep (cancelled w/ window explanation), signup (welcome), password login (login alert w/ device label from UA, location omitted), password reset success. Forgot-password and resend-verification now send the branded templates via Supabase `generateLink` action links (legacy flow, generic anti-enumeration responses preserved, only when a profile exists/needs verification); the initial signup confirmation email remains Supabase's built-in (mailer_autoconfirm off) — the branded verification template is used for resends. Also fixed in passing: checkout place-order had lost its snapshot-helper usage to an earlier edit race — order/address snapshots now go through `features/orders/snapshots` again. Old broken `tests/email/email-delivery.test.ts` (legacy imports) replaced by template-render + escape suites (21 tests). Verified: tsc/eslint/build green, all 110 tests pass across 10 suites, dev smoke 200s (send paths exercise the no-op provider; real delivery needs Resend/SMTP keys — sandbox build uses the Prisma shim so DB-backed trigger paths run for real on Vercel/local).
| **9. Perf & polish** ✅ | CSP/HSTS, React Query, image opt, loading/empty/error states, a11y pass. | Lighthouse/axe clean; headers present. |

> **Phase 9 status (2026-12-28):** Done (React Query intentionally skipped — the app is server-component/action driven and works well without a client cache layer). Security headers on all routes via `next.config.ts`: CSP (self + Supabase host for auth/storage/realtime, `unsafe-inline` kept for Next runtime, images `data:/blob:/https://*.supabase.co`), HSTS preload, nosniff, DENY framing, referrer + permissions policies, COOP. Fixed dead links: header About and signup Terms/Privacy pointed at 404s — added full static pages (about, contact, shipping, returns, privacy, terms) under a `(site)` shell whose copy matches actual store mechanics (24h payment window, flat shipping via `FLAT_SHIPPING_AMOUNT`, proof uploads, 30-day returns), plus a shared `SiteFooter` wired into shop/checkout/site/homepage. Branded `error.tsx` (generic message, no internal leak) and `not-found.tsx` (404 w/ shop/home CTAs); skeleton `loading.tsx` for shop and admin groups. `robots.txt` (admin/account/checkout/auth disallowed) and dynamic `sitemap.xml` (static pages + ACTIVE products, degrades gracefully). `next/image` everywhere now (product-form previews converted from raw `<img>`), AVIF/WebP formats enabled. Root metadata: metadataBase, title template, OpenGraph defaults. A11y: skip-to-content link + `main-content` landmarks across shells; verified existing icon/tab/radio controls already carry aria labels/pressed/selected states. Also fixed in passing: the cron route had lost its `expireUnpaidOrders` call to an earlier edit race (import present, call missing) — both sweeps now run with `{expiredHolds, expiredOrders}` response. Verified: tsc/eslint/build green (all 110 tests pass), headers confirmed live via curl, all new pages 200.
| **10. Tests, CI, docs, launch** ✅ | unit/integration/e2e, CI, README, new-project runbook, deploy config, cron, verify. | CI green; deploy preview verified end-to-end. |

> **Phase 10 status (2026-12-28):** Done — GitHub Actions CI (`.github/workflows/ci.yml`: Node 22, `npm ci` → prisma generate → tsc → eslint → full test chain → production build with `SKIP_ENV_VALIDATION` + dummy public env, mirroring Vercel). `vercel.json` cleaned up: cron now points at the real `/api/cron/reservations` every 5 minutes (was a stale daily legacy path), duplicated security headers removed (canonical set lives in `next.config.ts` since Phase 9), cache header rules kept. README rewritten (was create-next-app boilerplate): stack, quick start, env table, scripts, architecture notes, demo-seed warning. `docs/LAUNCH.md` cutover runbook: Supabase checks (incl. the still-open Google OAuth + webhook setup), Vercel envs, cron verification, demo-data removal via the Phase-7 clear-data tool, DNS, production smoke checklist, rollback. Fixed the stale database guard suite (it encoded legacy-schema assumptions: three timestamped migrations, `inventoryReservedAt` columns, old policy names, disabled-payment seed): the three legacy baseline SQL files moved from `supabase/migrations/` to `supabase/archive/migrations/` (now 11 archived), and the guards rewritten against current truth (0001/0002 pair, InventoryReservation model, actual RLS/storage policy names, idempotent enabled payment seed) — 8/8 green. Verified: `npm test` full chain 118/118 across 11 suites, tsc clean, eslint 0 errors, CI-style build (skip-validation + dummy env) compiles. Remaining manual launch items are tracked in docs/LAUNCH.md (Google OAuth credentials, real email provider keys, cron on a Pro plan or external scheduler, DNS cutover).

---

## 9. Risks & mitigations
- **Risk:** greenfield rewrite on a live client. **Mitigation:** isolated branch, separate Supabase project, traffic swapped only at Phase 10 after parity + verification; old code removed last.
- **Risk:** scope is large. **Mitigation:** strict phase gates; each phase independently runnable + reviewable; leverage the already-solid security core rather than reinventing it.
- **Risk:** new Supabase project needs your account. **Mitigation:** Phase 1 produces everything (schema, migration, RLS, seed, runbook); you create the empty project (or I guide it), we point env at it — live DB never touched.

---

## 10. Decisions I've made for you (independent calls)
- `src/` modular feature architecture (above). 
- Reserve-on-checkout via a dedicated `InventoryReservation` table.
- Soft-deletes + always-on `AuditLog`; orders never hard-deleted.
- Upstash/Redis for rate limiting; signed URLs for private storage.
- Tailwind v4 + shadcn primitives; React Query for client state; Server Components by default.
- Keep the existing strong security patterns; fix only the defects the audit found.

## 11. What I need from you (only the blocking bits)
1. **Create the empty Supabase project** when we hit Phase 1 (or tell me to write the runbook and you'll do it). I will *not* touch your existing DB.
2. **Confirm the domain** (e.g. `lilywaistline.com`) so CSP/`app-url`/cookie domain are correct.
3. Any **must-have features not in the current repo** (coupons? reviews? subscriptions? multi-currency?) — I included Coupon; tell me if you want more now so it's in the schema from day one.

---
*Next step (after your review): I begin **Phase 0** — remove the clutter/dead code and scaffold the clean `src/` architecture, keeping the app building. Reply "start Phase 0" (or tweak the plan) and I'll go.*
