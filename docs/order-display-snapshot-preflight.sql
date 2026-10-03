-- Read-only diagnostics for the failed order display snapshot migration.
-- Run these statements in the Supabase SQL Editor BEFORE retrying the migration.
-- They return schema metadata, counts, and record IDs only; they do not expose
-- customer addresses, product names, or update application data.

-- 1. Check which snapshot columns exist and whether they are nullable.
SELECT table_name, column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND (
    (table_name = 'Order' AND column_name IN (
      'shippingFirstName', 'shippingLastName', 'shippingCompany',
      'shippingAddressLine1', 'shippingAddressLine2', 'shippingCity',
      'shippingState', 'shippingPostalCode', 'shippingCountry', 'shippingPhone'
    ))
    OR (table_name = 'OrderItem' AND column_name IN (
      'productNameSnapshot', 'variantSizeSnapshot',
      'variantCompressionLevelSnapshot', 'variantColorSnapshot', 'variantSkuSnapshot'
    ))
  )
ORDER BY table_name, ordinal_position;

-- 2. Count orders whose saved-address FK no longer resolves.
SELECT
  COUNT(*) AS total_orders,
  COUNT(*) FILTER (WHERE a."id" IS NULL) AS missing_address_rows
FROM "Order" AS o
LEFT JOIN "Address" AS a ON a."id" = o."addressId";

-- 3. Count order items whose two stored FKs do not resolve, and detect
-- product/variant mismatches. A mismatch is not automatically unrecoverable:
-- the corrected backfill reads each label from its own stored FK.
SELECT
  COUNT(*) AS total_order_items,
  COUNT(*) FILTER (WHERE p."id" IS NULL) AS missing_product_rows,
  COUNT(*) FILTER (WHERE v."id" IS NULL) AS missing_variant_rows,
  COUNT(*) FILTER (
    WHERE p."id" IS NOT NULL
      AND v."id" IS NOT NULL
      AND v."productId" IS DISTINCT FROM oi."productId"
  ) AS product_variant_mismatch_rows
FROM "OrderItem" AS oi
LEFT JOIN "Product" AS p ON p."id" = oi."productId"
LEFT JOIN "ProductVariant" AS v ON v."id" = oi."variantId";

-- 4. If either missing-reference count above is nonzero, inspect at most 25
-- non-customer-identifying row IDs before deciding how to recover them.
SELECT
  oi."id" AS order_item_id,
  oi."productId",
  oi."variantId",
  (p."id" IS NOT NULL) AS product_reference_resolves,
  (v."id" IS NOT NULL) AS variant_reference_resolves,
  v."productId" AS variant_parent_product_id
FROM "OrderItem" AS oi
LEFT JOIN "Product" AS p ON p."id" = oi."productId"
LEFT JOIN "ProductVariant" AS v ON v."id" = oi."variantId"
WHERE p."id" IS NULL OR v."id" IS NULL
   OR v."productId" IS DISTINCT FROM oi."productId"
ORDER BY oi."id"
LIMIT 25;

-- 5. Run only if query 1 confirms all five OrderItem snapshot columns exist.
SELECT
  COUNT(*) AS total_order_items,
  COUNT(*) FILTER (WHERE "productNameSnapshot" IS NULL) AS missing_product_names,
  COUNT(*) FILTER (WHERE "variantSizeSnapshot" IS NULL) AS missing_sizes,
  COUNT(*) FILTER (WHERE "variantCompressionLevelSnapshot" IS NULL) AS missing_compression_levels,
  COUNT(*) FILTER (WHERE "variantSkuSnapshot" IS NULL) AS missing_skus
FROM "OrderItem";

-- 6. Discover migration-history tables. Do not create or modify any history.
SELECT table_schema, table_name
FROM information_schema.tables
WHERE (table_schema = 'supabase_migrations' AND table_name = 'schema_migrations')
   OR (table_schema = 'public' AND table_name = '_prisma_migrations')
ORDER BY table_schema, table_name;

-- 7a. Run only if query 6 shows supabase_migrations.schema_migrations.
SELECT version, name
FROM supabase_migrations.schema_migrations
ORDER BY version;

-- 7b. Run only if query 6 shows public._prisma_migrations.
SELECT migration_name, finished_at, rolled_back_at, applied_steps_count
FROM public._prisma_migrations
ORDER BY started_at;
