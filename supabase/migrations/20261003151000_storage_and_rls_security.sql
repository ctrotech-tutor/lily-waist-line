-- Fresh-project security baseline for the Next.js/Prisma application.
-- Apply only after 20261003150000_initial_application_schema.sql in a new
-- Supabase project. Application-table queries use server-side Prisma; no direct
-- anon/authenticated Data API policies are intentionally granted.

BEGIN;

-- Keep application data inaccessible through the public Data API by default.
-- The server-side Prisma connection uses the database owner role and continues
-- to work; do not FORCE RLS on these tables.
ALTER TABLE public."User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Product" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ProductVariant" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ProductImage" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."WishlistItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."CartItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Address" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Order" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."OrderItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."PaymentProof" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Shipment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."PaymentConfiguration" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
  public."User",
  public."Product",
  public."ProductVariant",
  public."ProductImage",
  public."WishlistItem",
  public."CartItem",
  public."Address",
  public."Order",
  public."OrderItem",
  public."PaymentProof",
  public."Shipment",
  public."PaymentConfiguration"
FROM anon, authenticated;

-- Prevent future tables created by the migration role from accidentally
-- acquiring Data API access through permissive default grants.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Storage policies use SECURITY DEFINER helpers to check the Prisma-backed
-- application role and order ownership without exposing app tables through RLS.
CREATE OR REPLACE FUNCTION public.is_current_storage_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public."User" AS storage_user
      WHERE storage_user."id"::text = auth.uid()::text
        AND storage_user."role"::text = 'ADMIN'
    );
$function$;

CREATE OR REPLACE FUNCTION public.can_access_payment_proof_storage(object_name text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  WITH path_parts AS (
    SELECT storage.foldername(object_name) AS segments
  )
  SELECT auth.uid() IS NOT NULL
    AND (
      public.is_current_storage_admin()
      OR EXISTS (
        SELECT 1
        FROM public."Order" AS storage_order
        CROSS JOIN path_parts
        WHERE path_parts.segments[1] = 'orders'
          AND path_parts.segments[2] IS NOT NULL
          AND path_parts.segments[3] = 'payment-proof'
          AND storage_order."id"::text = path_parts.segments[2]
          AND storage_order."userId"::text = auth.uid()::text
      )
    );
$function$;

REVOKE ALL ON FUNCTION public.is_current_storage_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_access_payment_proof_storage(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_current_storage_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.can_access_payment_proof_storage(text) TO anon, authenticated;

-- Create/update only the three buckets used by the application. Payment proofs
-- are private; public product images and avatars contain only display media.
INSERT INTO storage.buckets (
  id, name, public, file_size_limit, allowed_mime_types
)
VALUES (
  'product-images', 'product-images', true, 5242880,
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/x-png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  public = true,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

INSERT INTO storage.buckets (
  id, name, public, file_size_limit, allowed_mime_types
)
VALUES (
  'user-avatars', 'user-avatars', true, 2097152,
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  public = true,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

INSERT INTO storage.buckets (
  id, name, public, file_size_limit, allowed_mime_types
)
VALUES (
  'payment-proofs', 'payment-proofs', false, 10485760,
  ARRAY['image/png', 'image/jpeg', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public objects are limited to product images and avatars.
CREATE POLICY "fresh_product_images_public_read"
ON storage.objects
FOR SELECT TO public
USING (bucket_id = 'product-images');

CREATE POLICY "fresh_user_avatars_public_read"
ON storage.objects
FOR SELECT TO public
USING (bucket_id = 'user-avatars');

-- Product image writes are admin-only, including restrictive guards so another
-- permissive Storage policy cannot accidentally open this bucket for writes.
CREATE POLICY "fresh_product_images_insert_guard"
ON storage.objects AS RESTRICTIVE
FOR INSERT TO public
WITH CHECK (
  bucket_id IS DISTINCT FROM 'product-images'
  OR public.is_current_storage_admin()
);

CREATE POLICY "fresh_product_images_update_guard"
ON storage.objects AS RESTRICTIVE
FOR UPDATE TO public
USING (
  bucket_id IS DISTINCT FROM 'product-images'
  OR public.is_current_storage_admin()
)
WITH CHECK (
  bucket_id IS DISTINCT FROM 'product-images'
  OR public.is_current_storage_admin()
);

CREATE POLICY "fresh_product_images_delete_guard"
ON storage.objects AS RESTRICTIVE
FOR DELETE TO public
USING (
  bucket_id IS DISTINCT FROM 'product-images'
  OR public.is_current_storage_admin()
);

CREATE POLICY "fresh_product_images_admin_insert"
ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'product-images'
  AND public.is_current_storage_admin()
);

CREATE POLICY "fresh_product_images_admin_update"
ON storage.objects
FOR UPDATE TO authenticated
USING (
  bucket_id = 'product-images'
  AND public.is_current_storage_admin()
)
WITH CHECK (
  bucket_id = 'product-images'
  AND public.is_current_storage_admin()
);

CREATE POLICY "fresh_product_images_admin_delete"
ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'product-images'
  AND public.is_current_storage_admin()
);

-- Avatar paths are avatars/{auth-user-id}/{filename}; users may write only
-- inside their own folder. The bucket is public-read for profile display.
CREATE POLICY "fresh_user_avatars_insert_guard"
ON storage.objects AS RESTRICTIVE
FOR INSERT TO public
WITH CHECK (
  bucket_id IS DISTINCT FROM 'user-avatars'
  OR (
    (storage.foldername(name))[1] = 'avatars'
    AND (storage.foldername(name))[2] = auth.uid()::text
  )
);

CREATE POLICY "fresh_user_avatars_update_guard"
ON storage.objects AS RESTRICTIVE
FOR UPDATE TO public
USING (
  bucket_id IS DISTINCT FROM 'user-avatars'
  OR (
    (storage.foldername(name))[1] = 'avatars'
    AND (storage.foldername(name))[2] = auth.uid()::text
  )
)
WITH CHECK (
  bucket_id IS DISTINCT FROM 'user-avatars'
  OR (
    (storage.foldername(name))[1] = 'avatars'
    AND (storage.foldername(name))[2] = auth.uid()::text
  )
);

CREATE POLICY "fresh_user_avatars_delete_guard"
ON storage.objects AS RESTRICTIVE
FOR DELETE TO public
USING (
  bucket_id IS DISTINCT FROM 'user-avatars'
  OR (
    (storage.foldername(name))[1] = 'avatars'
    AND (storage.foldername(name))[2] = auth.uid()::text
  )
);

CREATE POLICY "fresh_user_avatars_owner_insert"
ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'user-avatars'
  AND (storage.foldername(name))[1] = 'avatars'
  AND (storage.foldername(name))[2] = auth.uid()::text
);

CREATE POLICY "fresh_user_avatars_owner_update"
ON storage.objects
FOR UPDATE TO authenticated
USING (
  bucket_id = 'user-avatars'
  AND (storage.foldername(name))[1] = 'avatars'
  AND (storage.foldername(name))[2] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'user-avatars'
  AND (storage.foldername(name))[1] = 'avatars'
  AND (storage.foldername(name))[2] = auth.uid()::text
);

CREATE POLICY "fresh_user_avatars_owner_delete"
ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'user-avatars'
  AND (storage.foldername(name))[1] = 'avatars'
  AND (storage.foldername(name))[2] = auth.uid()::text
);

-- Payment proofs use orders/{order-id}/payment-proof/{filename}, are private,
-- and are append-only for customers. Admins may read/delete through the policy
-- checks; the server-side service role is used for privileged cleanup.
CREATE POLICY "fresh_payment_proofs_select_guard"
ON storage.objects AS RESTRICTIVE
FOR SELECT TO public
USING (
  bucket_id IS DISTINCT FROM 'payment-proofs'
  OR public.can_access_payment_proof_storage(name)
);

CREATE POLICY "fresh_payment_proofs_owner_or_admin_read"
ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'payment-proofs'
  AND public.can_access_payment_proof_storage(name)
);

CREATE POLICY "fresh_payment_proofs_insert_guard"
ON storage.objects AS RESTRICTIVE
FOR INSERT TO public
WITH CHECK (
  bucket_id IS DISTINCT FROM 'payment-proofs'
  OR public.can_access_payment_proof_storage(name)
);

CREATE POLICY "fresh_payment_proofs_owner_or_admin_insert"
ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'payment-proofs'
  AND public.can_access_payment_proof_storage(name)
);

CREATE POLICY "fresh_payment_proofs_update_guard"
ON storage.objects AS RESTRICTIVE
FOR UPDATE TO public
USING (bucket_id IS DISTINCT FROM 'payment-proofs')
WITH CHECK (bucket_id IS DISTINCT FROM 'payment-proofs');

CREATE POLICY "fresh_payment_proofs_delete_guard"
ON storage.objects AS RESTRICTIVE
FOR DELETE TO public
USING (
  bucket_id IS DISTINCT FROM 'payment-proofs'
  OR public.is_current_storage_admin()
);

CREATE POLICY "fresh_payment_proofs_admin_delete"
ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'payment-proofs'
  AND public.is_current_storage_admin()
);

COMMIT;
