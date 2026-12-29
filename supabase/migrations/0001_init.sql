-- ============================================================================
-- Lily Waist Line — 0001_init.sql
-- Fresh Supabase Postgres schema for project "lily-waist-line" (us-east-1).
-- This matches prisma/schema.prisma exactly. Apply via the Supabase connector
-- (execute_query) or `prisma db push` once the project is reachable.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── Enums ──────────────────────────────────────────────────────────────────
CREATE TYPE "Role" AS ENUM ('CUSTOMER', 'ADMIN');
CREATE TYPE "ProductStatus" AS ENUM ('DRAFT', 'ACTIVE', 'ARCHIVED');
CREATE TYPE "PaymentMethod" AS ENUM ('CASH_APP', 'PAYPAL');
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'PAID', 'REJECTED');
CREATE TYPE "FulfillmentStatus" AS ENUM ('PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED');
CREATE TYPE "PaymentProofStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');
CREATE TYPE "ReservationStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'COMMITTED', 'RELEASED');
CREATE TYPE "CouponType" AS ENUM ('PERCENT', 'FIXED', 'FREE_SHIP');

-- ── Tables ─────────────────────────────────────────────────────────────────
CREATE TABLE "User" (
  id text PRIMARY KEY,
  email text UNIQUE NOT NULL,
  "fullName" text NOT NULL,
  phone text,
  "avatarUrl" text,
  "avatarStoragePath" text,
  role "Role" NOT NULL DEFAULT 'CUSTOMER',
  "emailVerified" boolean NOT NULL DEFAULT false,
  "isActive" boolean NOT NULL DEFAULT true,
  "deletedAt" timestamptz,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX "User_role_createdAt_idx" ON "User" (role, "createdAt" DESC);
CREATE INDEX "User_deletedAt_idx" ON "User" ("deletedAt");
CREATE INDEX "User_email_fullName_role_createdAt_idx" ON "User" (email, "fullName", role, "createdAt" DESC);

CREATE TABLE "Product" (
  id text PRIMARY KEY,
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  "shortDescription" text NOT NULL,
  description text NOT NULL,
  "basePrice" numeric NOT NULL,
  "compareAtPrice" numeric,
  currency text NOT NULL DEFAULT 'USD',
  status "ProductStatus" NOT NULL DEFAULT 'DRAFT',
  "deletedAt" timestamptz,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX "Product_status_createdAt_idx" ON "Product" (status, "createdAt" DESC);
CREATE INDEX "Product_deletedAt_idx" ON "Product" ("deletedAt");
CREATE INDEX "Product_basePrice_idx" ON "Product" ("basePrice");
CREATE INDEX "Product_status_basePrice_idx" ON "Product" (status, "basePrice");

CREATE TABLE "ProductVariant" (
  id text PRIMARY KEY,
  "productId" text NOT NULL,
  size text NOT NULL,
  "compressionLevel" text NOT NULL,
  color text,
  sku text UNIQUE NOT NULL,
  price numeric,
  "stockQuantity" integer NOT NULL DEFAULT 0,
  "lowStockThreshold" integer NOT NULL DEFAULT 5,
  position integer NOT NULL DEFAULT 0,
  "deletedAt" timestamptz,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX "ProductVariant_productId_deletedAt_idx" ON "ProductVariant" ("productId", "deletedAt");
CREATE INDEX "ProductVariant_sku_idx" ON "ProductVariant" (sku);
CREATE INDEX "ProductVariant_productId_size_compressionLevel_idx" ON "ProductVariant" ("productId", size, "compressionLevel");
CREATE INDEX "ProductVariant_size_stockQuantity_idx" ON "ProductVariant" (size, "stockQuantity");
CREATE INDEX "ProductVariant_compressionLevel_stockQuantity_idx" ON "ProductVariant" ("compressionLevel", "stockQuantity");
CREATE INDEX "ProductVariant_productId_stockQuantity_idx" ON "ProductVariant" ("productId", "stockQuantity" DESC);

CREATE TABLE "ProductImage" (
  id text PRIMARY KEY,
  "productId" text NOT NULL,
  url text NOT NULL,
  "storagePath" text NOT NULL,
  "altText" text,
  "imageType" text NOT NULL DEFAULT 'gallery',
  "variantId" text,
  "isDefault" boolean NOT NULL DEFAULT false,
  "sortOrder" integer NOT NULL DEFAULT 0,
  "deletedAt" timestamptz,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX "ProductImage_productId_imageType_sortOrder_idx" ON "ProductImage" ("productId", "imageType", "sortOrder");
CREATE INDEX "ProductImage_variantId_imageType_sortOrder_idx" ON "ProductImage" ("variantId", "imageType", "sortOrder");

CREATE TABLE "InventoryReservation" (
  id text PRIMARY KEY,
  "variantId" text NOT NULL,
  quantity integer NOT NULL,
  status "ReservationStatus" NOT NULL DEFAULT 'ACTIVE',
  "expiresAt" timestamptz NOT NULL,
  "cartItemId" text,
  "orderId" text,
  "checkoutSessionId" text,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "committedAt" timestamptz,
  "releasedAt" timestamptz
);
CREATE INDEX "InventoryReservation_status_expiresAt_idx" ON "InventoryReservation" (status, "expiresAt");
CREATE INDEX "InventoryReservation_variantId_status_idx" ON "InventoryReservation" ("variantId", status);

CREATE TABLE "CartItem" (
  id text PRIMARY KEY,
  "userId" text NOT NULL,
  "variantId" text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX "CartItem_userId_variantId_key" ON "CartItem" ("userId", "variantId");
CREATE INDEX "CartItem_userId_createdAt_idx" ON "CartItem" ("userId", "createdAt" DESC);

CREATE TABLE "WishlistItem" (
  id text PRIMARY KEY,
  "userId" text NOT NULL,
  "productId" text NOT NULL,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX "WishlistItem_userId_productId_key" ON "WishlistItem" ("userId", "productId");
CREATE INDEX "WishlistItem_userId_createdAt_idx" ON "WishlistItem" ("userId", "createdAt" DESC);

CREATE TABLE "Address" (
  id text PRIMARY KEY,
  "userId" text NOT NULL,
  label text,
  "firstName" text NOT NULL,
  "lastName" text NOT NULL,
  company text,
  "addressLine1" text NOT NULL,
  "addressLine2" text,
  city text NOT NULL,
  state text NOT NULL,
  "postalCode" text NOT NULL,
  country text NOT NULL,
  phone text,
  "isDefault" boolean NOT NULL DEFAULT false,
  "isBilling" boolean NOT NULL DEFAULT false,
  "deletedAt" timestamptz,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX "Address_userId_isDefault_createdAt_idx" ON "Address" ("userId", "isDefault" DESC, "createdAt" DESC);
CREATE INDEX "Address_userId_deletedAt_idx" ON "Address" ("userId", "deletedAt");

CREATE TABLE "Order" (
  id text PRIMARY KEY,
  "orderNumber" text UNIQUE NOT NULL,
  "idempotencyKey" text UNIQUE,
  "userId" text NOT NULL,
  "addressId" text NOT NULL,
  "shippingFirstName" text NOT NULL,
  "shippingLastName" text NOT NULL,
  "shippingCompany" text,
  "shippingAddressLine1" text NOT NULL,
  "shippingAddressLine2" text,
  "shippingCity" text NOT NULL,
  "shippingState" text NOT NULL,
  "shippingPostalCode" text NOT NULL,
  "shippingCountry" text NOT NULL,
  "shippingPhone" text,
  subtotal numeric NOT NULL,
  "shippingFee" numeric NOT NULL DEFAULT 0,
  "taxAmount" numeric NOT NULL DEFAULT 0,
  "discountAmount" numeric NOT NULL DEFAULT 0,
  "couponCode" text,
  total numeric NOT NULL,
  currency text NOT NULL DEFAULT 'USD',
  "paymentMethod" "PaymentMethod" NOT NULL,
  "paymentRecipient" text,
  "paymentUrl" text,
  "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
  "fulfillmentStatus" "FulfillmentStatus" NOT NULL DEFAULT 'PENDING',
  "paidAt" timestamptz,
  "fulfilledAt" timestamptz,
  metadata jsonb,
  locale text NOT NULL DEFAULT 'en',
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX "Order_userId_createdAt_idx" ON "Order" ("userId", "createdAt" DESC);
CREATE INDEX "Order_paymentStatus_fulfillmentStatus_createdAt_idx" ON "Order" ("paymentStatus", "fulfillmentStatus", "createdAt" DESC);
CREATE INDEX "Order_createdAt_paymentStatus_fulfillmentStatus_idx" ON "Order" ("createdAt" DESC, "paymentStatus", "fulfillmentStatus");

CREATE TABLE "OrderItem" (
  id text PRIMARY KEY,
  "orderId" text NOT NULL,
  "productId" text NOT NULL,
  "variantId" text NOT NULL,
  "productNameSnapshot" text NOT NULL,
  "variantSizeSnapshot" text NOT NULL,
  "variantCompressionLevelSnapshot" text NOT NULL,
  "variantColorSnapshot" text,
  "variantSkuSnapshot" text NOT NULL,
  quantity integer NOT NULL,
  "unitPrice" numeric NOT NULL,
  "discountAmount" numeric NOT NULL DEFAULT 0
);
CREATE INDEX "OrderItem_orderId_productId_idx" ON "OrderItem" ("orderId", "productId");
CREATE INDEX "OrderItem_variantId_idx" ON "OrderItem" ("variantId");

CREATE TABLE "PaymentProof" (
  id text PRIMARY KEY,
  "orderId" text NOT NULL,
  "storagePath" text NOT NULL,
  "fileName" text NOT NULL,
  "contentType" text NOT NULL,
  "fileSize" integer NOT NULL,
  "transactionRef" text,
  status "PaymentProofStatus" NOT NULL DEFAULT 'PENDING',
  "rejectionReason" text,
  "reviewedById" text,
  "reviewedAt" timestamptz,
  "uploadedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX "PaymentProof_orderId_status_uploadedAt_idx" ON "PaymentProof" ("orderId", status, "uploadedAt" DESC);

CREATE TABLE "Shipment" (
  id text PRIMARY KEY,
  "orderId" text NOT NULL,
  carrier text NOT NULL,
  "trackingNumber" text,
  "trackingUrl" text,
  status "FulfillmentStatus" NOT NULL DEFAULT 'SHIPPED',
  "estimatedDelivery" timestamptz,
  "shippedAt" timestamptz,
  "deliveredAt" timestamptz
);
CREATE INDEX "Shipment_orderId_shippedAt_idx" ON "Shipment" ("orderId", "shippedAt" DESC);
CREATE INDEX "Shipment_trackingNumber_idx" ON "Shipment" ("trackingNumber");

CREATE TABLE "PaymentConfiguration" (
  id text PRIMARY KEY,
  "paymentMethod" "PaymentMethod" UNIQUE NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  "cashAppHandle" text,
  "paypalEmail" text,
  "paypalHandle" text,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX "PaymentConfiguration_paymentMethod_idx" ON "PaymentConfiguration" ("paymentMethod");

CREATE TABLE "Coupon" (
  id text PRIMARY KEY,
  code text UNIQUE NOT NULL,
  type "CouponType" NOT NULL,
  value numeric NOT NULL,
  "minSubtotal" numeric NOT NULL DEFAULT 0,
  "maxDiscount" numeric,
  "expiresAt" timestamptz,
  "usageLimit" integer,
  "usedCount" integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX "Coupon_code_active_idx" ON "Coupon" (code, active);

CREATE TABLE "NewsletterSubscription" (
  id text PRIMARY KEY,
  email text UNIQUE NOT NULL,
  "confirmedAt" timestamptz,
  token text,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX "NewsletterSubscription_confirmedAt_idx" ON "NewsletterSubscription" ("confirmedAt");

CREATE TABLE "AuditLog" (
  id text PRIMARY KEY,
  "actorId" text,
  "actorRole" "Role",
  action text NOT NULL,
  entity text NOT NULL,
  "entityId" text,
  before jsonb,
  after jsonb,
  ip text,
  "userAgent" text,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX "AuditLog_entity_entityId_idx" ON "AuditLog" (entity, "entityId");
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog" ("createdAt" DESC);
CREATE INDEX "AuditLog_actorId_createdAt_idx" ON "AuditLog" ("actorId", "createdAt" DESC);

-- ── Foreign keys ───────────────────────────────────────────────────────────
ALTER TABLE "ProductVariant" ADD CONSTRAINT "ProductVariant_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"(id) ON DELETE CASCADE;
ALTER TABLE "ProductImage" ADD CONSTRAINT "ProductImage_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"(id) ON DELETE CASCADE;
ALTER TABLE "ProductImage" ADD CONSTRAINT "ProductImage_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"(id) ON DELETE CASCADE;
ALTER TABLE "InventoryReservation" ADD CONSTRAINT "InventoryReservation_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"(id);
ALTER TABLE "InventoryReservation" ADD CONSTRAINT "InventoryReservation_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"(id);
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"(id) ON DELETE CASCADE;
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"(id) ON DELETE CASCADE;
ALTER TABLE "WishlistItem" ADD CONSTRAINT "WishlistItem_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"(id) ON DELETE CASCADE;
ALTER TABLE "WishlistItem" ADD CONSTRAINT "WishlistItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"(id) ON DELETE CASCADE;
ALTER TABLE "Address" ADD CONSTRAINT "Address_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"(id) ON DELETE CASCADE;
ALTER TABLE "Order" ADD CONSTRAINT "Order_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"(id) ON DELETE CASCADE;
ALTER TABLE "Order" ADD CONSTRAINT "Order_addressId_fkey" FOREIGN KEY ("addressId") REFERENCES "Address"(id);
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"(id) ON DELETE CASCADE;
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"(id);
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"(id);
ALTER TABLE "PaymentProof" ADD CONSTRAINT "PaymentProof_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"(id) ON DELETE CASCADE;
ALTER TABLE "Shipment" ADD CONSTRAINT "Shipment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"(id) ON DELETE CASCADE;
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"(id);
