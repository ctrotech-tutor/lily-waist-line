-- ============================================================================
-- Lily Waist Line — 0002_security_storage_seed.sql
-- RLS on app tables (Prisma uses the service role, so app queries bypass RLS;
-- this blocks the public Data API), storage helper functions, buckets, storage
-- policies, and seed rows.
-- ============================================================================

-- ── RLS on application tables ────────────────────────────────────────────────
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Product" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ProductVariant" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ProductImage" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WishlistItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CartItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Address" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Order" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "OrderItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PaymentProof" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Shipment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PaymentConfiguration" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Coupon" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "NewsletterSubscription" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AuditLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "InventoryReservation" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
  "User", "Product", "ProductVariant", "ProductImage", "WishlistItem",
  "CartItem", "Address", "Order", "OrderItem", "PaymentProof", "Shipment",
  "PaymentConfiguration", "Coupon", "NewsletterSubscription", "AuditLog", "InventoryReservation"
FROM anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- ── Storage helper functions (SECURITY DEFINER) ──────────────────────────────
CREATE OR REPLACE FUNCTION public.is_current_storage_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public."User" su
      WHERE su."id"::text = auth.uid()::text
        AND su."role"::text = 'ADMIN'
    );
$$;

CREATE OR REPLACE FUNCTION public.can_access_payment_proof_storage(object_name text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  WITH path_parts AS (SELECT storage.foldername(object_name) AS segments)
  SELECT auth.uid() IS NOT NULL AND (
    public.is_current_storage_admin()
    OR EXISTS (
      SELECT 1 FROM public."Order" so
      CROSS JOIN path_parts
      WHERE path_parts.segments[1] = 'orders'
        AND path_parts.segments[2] IS NOT NULL
        AND path_parts.segments[3] = 'payment-proof'
        AND so."id"::text = path_parts.segments[2]
        AND so."userId"::text = auth.uid()::text
    )
  );
$$;

REVOKE ALL ON FUNCTION public.is_current_storage_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_access_payment_proof_storage(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_current_storage_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.can_access_payment_proof_storage(text) TO anon, authenticated;

-- ── Storage buckets ──────────────────────────────────────────────────────────
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES
  ('product-images', 'product-images', true, 5242880, ARRAY['image/jpeg','image/jpg','image/png','image/x-png','image/webp','image/gif']),
  ('user-avatars', 'user-avatars', true, 2097152, ARRAY['image/jpeg','image/jpg','image/png','image/webp']),
  ('payment-proofs', 'payment-proofs', false, 10485760, ARRAY['image/png','image/jpeg','image/webp'])
ON CONFLICT (id) DO NOTHING;

-- Public read for product images + avatars
CREATE POLICY "product_images_public_read" ON storage.objects FOR SELECT TO public USING (bucket_id = 'product-images');
CREATE POLICY "user_avatars_public_read" ON storage.objects FOR SELECT TO public USING (bucket_id = 'user-avatars');

-- Product images: admin-only writes (restrictive guards + admin policies)
CREATE POLICY "product_images_insert_guard" ON storage.objects AS RESTRICTIVE FOR INSERT TO public WITH CHECK (bucket_id IS DISTINCT FROM 'product-images' OR public.is_current_storage_admin());
CREATE POLICY "product_images_update_guard" ON storage.objects AS RESTRICTIVE FOR UPDATE TO public USING (bucket_id IS DISTINCT FROM 'product-images' OR public.is_current_storage_admin()) WITH CHECK (bucket_id IS DISTINCT FROM 'product-images' OR public.is_current_storage_admin());
CREATE POLICY "product_images_delete_guard" ON storage.objects AS RESTRICTIVE FOR DELETE TO public USING (bucket_id IS DISTINCT FROM 'product-images' OR public.is_current_storage_admin());
CREATE POLICY "product_images_admin_insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'product-images' AND public.is_current_storage_admin());
CREATE POLICY "product_images_admin_update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'product-images' AND public.is_current_storage_admin()) WITH CHECK (bucket_id = 'product-images' AND public.is_current_storage_admin());
CREATE POLICY "product_images_admin_delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'product-images' AND public.is_current_storage_admin());

-- Avatars: owner-folder scoped (avatars/{uid}/...)
CREATE POLICY "user_avatars_insert_guard" ON storage.objects AS RESTRICTIVE FOR INSERT TO public WITH CHECK (bucket_id IS DISTINCT FROM 'user-avatars' OR ((storage.foldername(name))[1] = 'avatars' AND (storage.foldername(name))[2] = auth.uid()::text));
CREATE POLICY "user_avatars_update_guard" ON storage.objects AS RESTRICTIVE FOR UPDATE TO public USING (bucket_id IS DISTINCT FROM 'user-avatars' OR ((storage.foldername(name))[1] = 'avatars' AND (storage.foldername(name))[2] = auth.uid()::text)) WITH CHECK (bucket_id IS DISTINCT FROM 'user-avatars' OR ((storage.foldername(name))[1] = 'avatars' AND (storage.foldername(name))[2] = auth.uid()::text));
CREATE POLICY "user_avatars_delete_guard" ON storage.objects AS RESTRICTIVE FOR DELETE TO public USING (bucket_id IS DISTINCT FROM 'user-avatars' OR ((storage.foldername(name))[1] = 'avatars' AND (storage.foldername(name))[2] = auth.uid()::text));
CREATE POLICY "user_avatars_owner_insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'user-avatars' AND (storage.foldername(name))[1] = 'avatars' AND (storage.foldername(name))[2] = auth.uid()::text);
CREATE POLICY "user_avatars_owner_update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'user-avatars' AND (storage.foldername(name))[1] = 'avatars' AND (storage.foldername(name))[2] = auth.uid()::text) WITH CHECK (bucket_id = 'user-avatars' AND (storage.foldername(name))[1] = 'avatars' AND (storage.foldername(name))[2] = auth.uid()::text);
CREATE POLICY "user_avatars_owner_delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'user-avatars' AND (storage.foldername(name))[1] = 'avatars' AND (storage.foldername(name))[2] = auth.uid()::text);

-- Payment proofs: private, owner-append + admin read/delete
CREATE POLICY "payment_proofs_select_guard" ON storage.objects AS RESTRICTIVE FOR SELECT TO public USING (bucket_id IS DISTINCT FROM 'payment-proofs' OR public.can_access_payment_proof_storage(name));
CREATE POLICY "payment_proofs_owner_or_admin_read" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'payment-proofs' AND public.can_access_payment_proof_storage(name));
CREATE POLICY "payment_proofs_insert_guard" ON storage.objects AS RESTRICTIVE FOR INSERT TO public WITH CHECK (bucket_id IS DISTINCT FROM 'payment-proofs' OR public.can_access_payment_proof_storage(name));
CREATE POLICY "payment_proofs_owner_or_admin_insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'payment-proofs' AND public.can_access_payment_proof_storage(name));
CREATE POLICY "payment_proofs_update_guard" ON storage.objects AS RESTRICTIVE FOR UPDATE TO public USING (bucket_id IS DISTINCT FROM 'payment-proofs') WITH CHECK (bucket_id IS DISTINCT FROM 'payment-proofs');
CREATE POLICY "payment_proofs_delete_guard" ON storage.objects AS RESTRICTIVE FOR DELETE TO public USING (bucket_id IS DISTINCT FROM 'payment-proofs' OR public.is_current_storage_admin());
CREATE POLICY "payment_proofs_admin_delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'payment-proofs' AND public.is_current_storage_admin());

-- ── Seed: payment configurations ─────────────────────────────────────────────
INSERT INTO "PaymentConfiguration" (id, "paymentMethod", enabled) VALUES
  (gen_random_uuid()::text, 'CASH_APP', true),
  (gen_random_uuid()::text, 'PAYPAL', true)
ON CONFLICT ("paymentMethod") DO NOTHING;
