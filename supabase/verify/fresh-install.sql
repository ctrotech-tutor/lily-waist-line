-- Read-only checks to run in the NEW Supabase project's SQL Editor after
-- `supabase db push`. These queries return schema/security metadata and counts,
-- not customer PII or payment-recipient values.

-- 1. Required Prisma-backed application tables.
WITH expected(table_name) AS (
  VALUES
    ('User'), ('Product'), ('ProductVariant'), ('ProductImage'),
    ('WishlistItem'), ('CartItem'), ('Address'), ('Order'), ('OrderItem'),
    ('PaymentProof'), ('Shipment'), ('PaymentConfiguration')
)
SELECT table_name, to_regclass(format('public.%I', table_name)) IS NOT NULL AS exists
FROM expected
ORDER BY table_name;

-- 2. App-table RLS must be enabled, not forced (Prisma connects as the owner).
SELECT c.relname AS table_name,
       c.relrowsecurity AS rls_enabled,
       c.relforcerowsecurity AS rls_forced
FROM pg_class AS c
JOIN pg_namespace AS n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind IN ('r', 'p')
  AND c.relname IN (
    'User', 'Product', 'ProductVariant', 'ProductImage', 'WishlistItem',
    'CartItem', 'Address', 'Order', 'OrderItem', 'PaymentProof',
    'Shipment', 'PaymentConfiguration'
  )
ORDER BY c.relname;

-- 3. Anon/authenticated roles must not have direct SELECT access to app tables.
SELECT table_name,
       has_table_privilege('anon', format('public.%I', table_name), 'SELECT') AS anon_can_select,
       has_table_privilege('authenticated', format('public.%I', table_name), 'SELECT') AS authenticated_can_select
FROM (VALUES
  ('User'), ('Product'), ('ProductVariant'), ('ProductImage'),
  ('WishlistItem'), ('CartItem'), ('Address'), ('Order'), ('OrderItem'),
  ('PaymentProof'), ('Shipment'), ('PaymentConfiguration')
) AS expected(table_name)
ORDER BY table_name;

-- 4. Expected buckets and their privacy/size settings.
SELECT id, public, file_size_limit, allowed_mime_types
FROM storage.buckets
WHERE id IN ('product-images', 'user-avatars', 'payment-proofs')
ORDER BY id;

-- 5. Storage policies installed by the fresh baseline.
SELECT policyname, cmd, roles, qual IS NOT NULL AS has_using,
       with_check IS NOT NULL AS has_check
FROM pg_policies
WHERE schemaname = 'storage'
  AND tablename = 'objects'
  AND policyname LIKE 'fresh_%'
ORDER BY policyname, cmd;

-- 6. Payment choices must start disabled until the owner enters real details.
SELECT "paymentMethod", enabled,
       ("cashAppHandle" IS NOT NULL) AS has_cash_app_handle,
       ("paypalEmail" IS NOT NULL OR "paypalHandle" IS NOT NULL) AS has_paypal_destination
FROM public."PaymentConfiguration"
ORDER BY "paymentMethod";

-- 7. Admin count only; no email addresses are returned.
SELECT COUNT(*) FILTER (WHERE "role" = 'ADMIN') AS admin_count,
       COUNT(*) FILTER (WHERE "role" = 'CUSTOMER') AS customer_count
FROM public."User";

-- 8. Migration versions recorded by Supabase after the push.
SELECT version, name
FROM supabase_migrations.schema_migrations
ORDER BY version;
