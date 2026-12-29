-- Fresh install defaults: payment methods are present but disabled until the
-- owner enters and verifies real recipient details in the admin settings.
-- This avoids accepting orders with missing or guessed payment destinations.
BEGIN;

INSERT INTO public."PaymentConfiguration" (
  "id",
  "paymentMethod",
  "enabled",
  "createdAt",
  "updatedAt"
)
VALUES
  (gen_random_uuid()::text, 'CASH_APP', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'PAYPAL', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("paymentMethod") DO NOTHING;

COMMIT;
