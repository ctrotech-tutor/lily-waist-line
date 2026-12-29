-- Tier 5: first-party funnel events, automation health, and email delivery logs.
-- Idempotent: safe to re-run. Application ids remain text.
-- Privacy: no IP address, user agent, recipient email, or free-form customer data is stored.

CREATE TABLE IF NOT EXISTS "StorefrontEvent" (
  "id" text NOT NULL DEFAULT gen_random_uuid()::text,
  "eventType" text NOT NULL,
  "path" text,
  "productId" text,
  "variantId" text,
  "sessionId" text,
  "userId" text,
  "metadata" jsonb,
  "createdAt" timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "StorefrontEvent_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "StorefrontEvent_eventType_check" CHECK ("eventType" IN (
    'page_view',
    'product_view',
    'fit_finder_started',
    'fit_finder_completed',
    'fit_result_view',
    'add_to_cart',
    'bundle_set_added',
    'checkout_started',
    'checkout_view',
    'order_placed',
    'payment_proof_uploaded',
    'review_submitted',
    'photo_submitted',
    'referral_landing_view',
    'loyalty_view'
  )),
  CONSTRAINT "StorefrontEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "StorefrontEvent_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "StorefrontEvent_eventType_createdAt_idx"
  ON "StorefrontEvent"("eventType", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "StorefrontEvent_sessionId_createdAt_idx"
  ON "StorefrontEvent"("sessionId", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "StorefrontEvent_userId_createdAt_idx"
  ON "StorefrontEvent"("userId", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "StorefrontEvent_productId_createdAt_idx"
  ON "StorefrontEvent"("productId", "createdAt" DESC);

CREATE TABLE IF NOT EXISTS "AutomationRun" (
  "id" text NOT NULL DEFAULT gen_random_uuid()::text,
  "jobName" text NOT NULL,
  "status" text NOT NULL,
  "counts" jsonb,
  "errorMessage" text,
  "startedAt" timestamp(6) NOT NULL,
  "finishedAt" timestamp(6),
  "createdAt" timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AutomationRun_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AutomationRun_status_check" CHECK ("status" IN ('RUNNING', 'SUCCESS', 'FAILED'))
);
CREATE INDEX IF NOT EXISTS "AutomationRun_jobName_createdAt_idx"
  ON "AutomationRun"("jobName", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "AutomationRun_status_createdAt_idx"
  ON "AutomationRun"("status", "createdAt" DESC);

CREATE TABLE IF NOT EXISTS "EmailDeliveryLog" (
  "id" text NOT NULL DEFAULT gen_random_uuid()::text,
  "triggerName" text NOT NULL,
  "provider" text,
  "status" text NOT NULL,
  "errorMessage" text,
  "createdAt" timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "EmailDeliveryLog_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "EmailDeliveryLog_status_check" CHECK ("status" IN ('SENT', 'FAILED', 'SKIPPED'))
);
CREATE INDEX IF NOT EXISTS "EmailDeliveryLog_triggerName_createdAt_idx"
  ON "EmailDeliveryLog"("triggerName", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "EmailDeliveryLog_status_createdAt_idx"
  ON "EmailDeliveryLog"("status", "createdAt" DESC);

ALTER TABLE "StorefrontEvent" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AutomationRun" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "EmailDeliveryLog" ENABLE ROW LEVEL SECURITY;
