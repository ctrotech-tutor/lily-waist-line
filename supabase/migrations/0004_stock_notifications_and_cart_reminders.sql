-- Back-in-stock notifications + abandoned-cart reminder tracking.
-- Idempotent: safe to re-run against an existing database.
-- Note: application ids are text (Prisma String @id), so FK columns are text.

CREATE TABLE IF NOT EXISTS "StockNotification" (
  "id" text NOT NULL DEFAULT gen_random_uuid()::text,
  "email" text NOT NULL,
  "productId" text NOT NULL,
  "variantId" text,
  "notifiedAt" timestamp(6),
  "createdAt" timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "StockNotification_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "StockNotification_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "StockNotification_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- One pending alert per email per variant, and per email per product
-- (product-wide signups have a NULL variantId; the partial indexes keep
-- both scopes duplicate-free without blocking the other scope).
CREATE UNIQUE INDEX IF NOT EXISTS "StockNotification_email_variant_key"
  ON "StockNotification"("email", "variantId") WHERE "variantId" IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "StockNotification_email_product_key"
  ON "StockNotification"("email", "productId") WHERE "variantId" IS NULL;
CREATE INDEX IF NOT EXISTS "StockNotification_notifiedAt_productId_idx"
  ON "StockNotification"("notifiedAt", "productId");
CREATE INDEX IF NOT EXISTS "StockNotification_email_idx" ON "StockNotification"("email");

ALTER TABLE "StockNotification" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "lastCartReminderAt" timestamp(6);
