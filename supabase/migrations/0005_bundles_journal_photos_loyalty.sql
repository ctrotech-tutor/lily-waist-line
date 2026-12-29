-- Tier 3: bundles, journal posts, customer photos, loyalty + referrals.
-- Idempotent: safe to re-run against an existing database.
-- Note: application ids are text (Prisma String @id), so FK columns are text.

CREATE TABLE IF NOT EXISTS "Bundle" (
  "id" text NOT NULL DEFAULT gen_random_uuid()::text,
  "name" text NOT NULL,
  "slug" text NOT NULL,
  "description" text,
  "discountPercent" integer NOT NULL,
  "isActive" boolean NOT NULL DEFAULT true,
  "sortOrder" integer NOT NULL DEFAULT 0,
  "createdAt" timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Bundle_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Bundle_slug_key" UNIQUE ("slug"),
  CONSTRAINT "Bundle_discountPercent_check" CHECK ("discountPercent" >= 1 AND "discountPercent" <= 90)
);
CREATE INDEX IF NOT EXISTS "Bundle_isActive_sortOrder_idx" ON "Bundle"("isActive", "sortOrder");

CREATE TABLE IF NOT EXISTS "BundleProduct" (
  "bundleId" text NOT NULL,
  "productId" text NOT NULL,
  CONSTRAINT "BundleProduct_pkey" PRIMARY KEY ("bundleId", "productId"),
  CONSTRAINT "BundleProduct_bundleId_fkey" FOREIGN KEY ("bundleId") REFERENCES "Bundle"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "BundleProduct_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "BundleProduct_productId_idx" ON "BundleProduct"("productId");

CREATE TABLE IF NOT EXISTS "Post" (
  "id" text NOT NULL DEFAULT gen_random_uuid()::text,
  "slug" text NOT NULL,
  "title" text NOT NULL,
  "excerpt" text NOT NULL,
  "body" text NOT NULL,
  "coverImageUrl" text,
  "status" text NOT NULL DEFAULT 'DRAFT',
  "publishedAt" timestamp(6),
  "createdAt" timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Post_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Post_slug_key" UNIQUE ("slug"),
  CONSTRAINT "Post_status_check" CHECK ("status" IN ('DRAFT', 'PUBLISHED'))
);
CREATE INDEX IF NOT EXISTS "Post_status_publishedAt_idx" ON "Post"("status", "publishedAt" DESC);

CREATE TABLE IF NOT EXISTS "CustomerPhoto" (
  "id" text NOT NULL DEFAULT gen_random_uuid()::text,
  "userId" text,
  "productId" text NOT NULL,
  "orderId" text,
  "authorName" text NOT NULL,
  "imageUrl" text NOT NULL,
  "storagePath" text NOT NULL,
  "caption" text,
  "isPublished" boolean NOT NULL DEFAULT false,
  "createdAt" timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CustomerPhoto_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CustomerPhoto_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "CustomerPhoto_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "CustomerPhoto_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "CustomerPhoto_productId_isPublished_createdAt_idx"
  ON "CustomerPhoto"("productId", "isPublished", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "CustomerPhoto_isPublished_createdAt_idx"
  ON "CustomerPhoto"("isPublished", "createdAt" DESC);

CREATE TABLE IF NOT EXISTS "LoyaltyTransaction" (
  "id" text NOT NULL DEFAULT gen_random_uuid()::text,
  "userId" text NOT NULL,
  "orderId" text,
  "relatedUserId" text,
  "type" text NOT NULL,
  "points" integer NOT NULL,
  "balanceAfter" integer NOT NULL,
  "note" text,
  "createdAt" timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "LoyaltyTransaction_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "LoyaltyTransaction_type_check" CHECK ("type" IN (
    'EARN', 'EARN_REVERSAL', 'REDEEM', 'REDEEM_REFUND',
    'REFERRAL_BONUS', 'BONUS_REVERSAL', 'WELCOME_BONUS', 'ADMIN_ADJUST'
  )),
  CONSTRAINT "LoyaltyTransaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "LoyaltyTransaction_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "LoyaltyTransaction_relatedUserId_fkey" FOREIGN KEY ("relatedUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "LoyaltyTransaction_userId_createdAt_idx"
  ON "LoyaltyTransaction"("userId", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "LoyaltyTransaction_orderId_idx" ON "LoyaltyTransaction"("orderId");

ALTER TABLE "Bundle" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "BundleProduct" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Post" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CustomerPhoto" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "LoyaltyTransaction" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "loyaltyPoints" integer NOT NULL DEFAULT 0;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "referralCode" text;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "referredByUserId" text;
CREATE UNIQUE INDEX IF NOT EXISTS "User_referralCode_key" ON "User"("referralCode") WHERE "referralCode" IS NOT NULL;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'User_referredByUserId_fkey') THEN
    ALTER TABLE "User" ADD CONSTRAINT "User_referredByUserId_fkey"
      FOREIGN KEY ("referredByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "bundleDiscountAmount" numeric(10, 2) NOT NULL DEFAULT 0;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "loyaltyDiscountAmount" numeric(10, 2) NOT NULL DEFAULT 0;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "loyaltyPointsRedeemed" integer NOT NULL DEFAULT 0;

-- Starter journal posts (real, useful content; admins can edit anytime).
INSERT INTO "Post" ("slug", "title", "excerpt", "body", "status", "publishedAt") VALUES
(
  'how-to-measure-your-waist',
  'How to measure your waist for a trainer that actually fits',
  'Ninety percent of fit problems start with the wrong measurement. Here is the two minute routine that prevents most exchanges.',
  'Waist trainers are sized by your natural waist, not by your jeans or dress size. That single fact explains most fit surprises, and it is also why measuring once, properly, is worth two minutes before you order.

Stand tall and relaxed with your feet together. Find your natural waist, which is the narrowest part of your torso, just above your belly button. Breathe out normally and stop there. Do not suck in, and do not measure over thick clothing.

Wrap a soft tape snugly around that line. It should sit flat against your skin with no gap and no digging. Read the number at a normal breath, then match it to the size chart: S is 26 to 28 inches, M is 29 to 31, L is 32 to 34, and XL is 35 to 38.

Right on a boundary? For Light and Medium compression, your usual clothing size is a fair starting point. For High compression we recommend sizing up, because High fits snug from the first wear by design.

Still unsure between two sizes? Email us your measurement and the compression you are eyeing. We reply within one business day and would much rather confirm your fit before you order than handle an exchange after.',
  'PUBLISHED', CURRENT_TIMESTAMP
),
(
  'choosing-your-compression-level',
  'Light, Medium, or High: choosing your compression level',
  'Compression is the difference between gentle structure and maximum sculpt. Here is how each level actually feels, and who tends to love it.',
  'Light is the softest level. It feels like light structure rather than a squeeze, so it is easy to wear for long stretches at work, running errands, or easing into shapewear for the first time. Choose Light if comfort comes first.

Medium is our all rounder. It gives a noticeably firmer hold and more visible smoothing under fitted clothes. Choose Medium if you have worn shapewear before, or for workouts and longer active days.

High is the firmest level, with the strongest smoothing effect through the waist and midsection. Expect a snug embrace from the first wear. Choose High for maximum sculpt, and size up if you are between sizes.

New to waist trainers? Start at Medium even if High sounds tempting. You can always go firmer next time once you know how your body responds, and the fit finder on our site will walk you through it in about thirty seconds.',
  'PUBLISHED', CURRENT_TIMESTAMP
),
(
  'how-manual-payments-work',
  'How manual payments work at Lily Waist Line',
  'No card forms, no stored payment details. Here is exactly what happens between placing your order and us shipping it, step by step.',
  'We accept manual payments by Cash App in the United States and PayPal elsewhere. It keeps card details completely out of our hands: your payment happens inside your own Cash App or PayPal account.

When you place an order, we reserve your items for 24 hours and show you the exact amount plus where to send it. Send the payment, then upload a clear screenshot of it on your order page. That screenshot is how we match your payment to your order.

We verify most payments within one business day and email you the moment yours is confirmed. Your order then moves into processing and ships with tracking included in the flat $10 shipping fee.

If the 24 hour window closes before you pay, the order cancels automatically and the stock returns to the shop. You can simply place a fresh order whenever you are ready. And if you paid but forgot the screenshot, upload it as soon as you can and email us your order number.',
  'PUBLISHED', CURRENT_TIMESTAMP
)
ON CONFLICT ("slug") DO NOTHING;
