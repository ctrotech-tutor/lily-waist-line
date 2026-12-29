-- Tier 4: lifecycle email idempotency + first bundle activation.
-- Idempotent: safe to re-run. Application ids remain text.

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "lastLoyaltyReminderAt" timestamp(6);
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "lastReferralInviteAt" timestamp(6);
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "postDeliveryPromptSentAt" timestamp(6);
ALTER TABLE "PaymentProof" ADD COLUMN IF NOT EXISTS "receiptEmailSentAt" timestamp(6);

CREATE INDEX IF NOT EXISTS "Order_postDeliveryPromptSentAt_idx"
  ON "Order"("postDeliveryPromptSentAt", "fulfilledAt");

-- First merchandising bundle. The links are created only when all three
-- demo catalog products exist, so fresh databases stay clean and the demo
-- seed can create the same bundle after inserting products.
DO $$
DECLARE
  bundle_row_id text;
  product_row_id text;
BEGIN
  IF (SELECT COUNT(*) FROM "Product" WHERE "slug" IN (
    'postpartum-recovery-trainer',
    'everyday-comfort-waist-trainer',
    'sculpting-classic-waist-trainer'
  ) AND "deletedAt" IS NULL) = 3 THEN
    INSERT INTO "Bundle" ("id", "name", "slug", "description", "discountPercent", "isActive", "sortOrder", "createdAt", "updatedAt")
    VALUES (
      gen_random_uuid()::text,
      'Complete the set',
      'complete-the-set',
      'One of each trainer, so you can match compression and comfort to the day. The discount applies automatically when all three styles are in your cart.',
      10,
      true,
      0,
      CURRENT_TIMESTAMP,
      CURRENT_TIMESTAMP
    )
    ON CONFLICT ("slug") DO NOTHING
    RETURNING "id" INTO bundle_row_id;

    IF bundle_row_id IS NULL THEN
      SELECT "id" INTO bundle_row_id FROM "Bundle" WHERE "slug" = 'complete-the-set';
    END IF;

    UPDATE "Bundle"
    SET "name" = 'Complete the set',
        "description" = 'One of each trainer, so you can match compression and comfort to the day. The discount applies automatically when all three styles are in your cart.',
        "discountPercent" = 10,
        "isActive" = true,
        "sortOrder" = 0,
        "updatedAt" = CURRENT_TIMESTAMP
    WHERE "id" = bundle_row_id;

    FOR product_row_id IN
      SELECT "id" FROM "Product"
      WHERE "slug" IN (
        'postpartum-recovery-trainer',
        'everyday-comfort-waist-trainer',
        'sculpting-classic-waist-trainer'
      ) AND "deletedAt" IS NULL
    LOOP
      INSERT INTO "BundleProduct" ("bundleId", "productId")
      VALUES (bundle_row_id, product_row_id)
      ON CONFLICT ("bundleId", "productId") DO NOTHING;
    END LOOP;
  END IF;
END $$;
