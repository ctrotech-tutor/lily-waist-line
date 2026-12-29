-- Reviews + payment reminder tracking.
-- Idempotent: safe to re-run against an existing database.

CREATE TABLE IF NOT EXISTS "Review" (
  "id" text NOT NULL DEFAULT gen_random_uuid()::text,
  "productId" text NOT NULL,
  "userId" text,
  "orderId" text,
  "authorName" text NOT NULL,
  "rating" integer NOT NULL,
  "title" text,
  "body" text NOT NULL,
  "sizePurchased" text,
  "verifiedPurchase" boolean NOT NULL DEFAULT false,
  "isPublished" boolean NOT NULL DEFAULT true,
  "createdAt" timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Review_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Review_rating_check" CHECK ("rating" >= 1 AND "rating" <= 5),
  CONSTRAINT "Review_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "Review_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "Review_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "Review_userId_productId_key" ON "Review"("userId", "productId");
CREATE INDEX IF NOT EXISTS "Review_productId_isPublished_createdAt_idx" ON "Review"("productId", "isPublished", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "Review_userId_idx" ON "Review"("userId");

ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "paymentReminderEarlyAt" timestamp(6);
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "paymentReminderFinalAt" timestamp(6);

ALTER TABLE "Review" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "reviews_public_read_published" ON "Review";
CREATE POLICY "reviews_public_read_published" ON "Review" FOR SELECT TO public USING ("isPublished" = true);
