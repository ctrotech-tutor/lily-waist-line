import "server-only";

import { getSupabaseAdmin } from "@/lib/supabase/admin";

/**
 * Storage helpers (Supabase Storage via the service-role client).
 *
 * Buckets (provisioned in Phase 1):
 * - product-images (public)   - catalog media, admin-written
 * - user-avatars   (public)   - avatars/{userId}/…
 * - payment-proofs (PRIVATE)  - proofs/{orderId}/… served ONLY via signed URLs
 *
 * Rule: never persist a public URL for payment-proofs. Store `storagePath`
 * on the DB row and mint short-lived signed URLs at read time.
 */

export const STORAGE_BUCKETS = {
  productImages: "product-images",
  userAvatars: "user-avatars",
  paymentProofs: "payment-proofs",
} as const;

export type StorageBucket =
  (typeof STORAGE_BUCKETS)[keyof typeof STORAGE_BUCKETS];

/** Storage path for a payment proof upload. */
export function paymentProofPath(orderId: string, fileName: string): string {
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `${orderId}/${Date.now()}-${safeName}`;
}

/**
 * Storage path for a user avatar upload.
 * Matches the Phase-1 storage policy convention `avatars/{uid}/…`
 * on the public `user-avatars` bucket.
 */
export function avatarPath(userId: string, fileName: string): string {
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "jpg";
  return `avatars/${userId}/avatar-${Date.now()}.${ext.replace(/[^a-z0-9]/g, "") || "jpg"}`;
}

/** Storage path for a customer photo (public product-images bucket). */
export function customerPhotoPath(userId: string, fileName: string): string {
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `customer-photos/${userId}/${Date.now()}-${safeName}`;
}

export async function uploadObject(
  bucket: StorageBucket,
  path: string,
  body: ArrayBuffer | Blob | Buffer,
  contentType: string,
): Promise<{ path: string }> {
  const { error } = await getSupabaseAdmin()
    .storage.from(bucket)
    .upload(path, body, { contentType, upsert: false });
  if (error) throw new Error(`Storage upload failed: ${error.message}`);
  return { path };
}

/** Public URL - only valid for the two public buckets. */
export function getPublicUrl(bucket: StorageBucket, path: string): string {
  return getSupabaseAdmin().storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

/**
 * Signed URL for private objects (payment proofs). Default TTL 15 min -
 * long enough to review, short enough to limit exposure if leaked.
 */
export async function getSignedUrl(
  bucket: StorageBucket,
  path: string,
  expiresInSeconds = 15 * 60,
): Promise<string> {
  const { data, error } = await getSupabaseAdmin()
    .storage.from(bucket)
    .createSignedUrl(path, expiresInSeconds);
  if (error || !data?.signedUrl) {
    throw new Error(`Failed to create signed URL: ${error?.message ?? "unknown error"}`);
  }
  return data.signedUrl;
}

/** Mint signed URLs for many private objects (e.g. an order's proofs). */
export async function getSignedUrls(
  bucket: StorageBucket,
  paths: string[],
  expiresInSeconds = 15 * 60,
): Promise<Array<{ path: string; signedUrl: string | null }>> {
  if (paths.length === 0) return [];
  const { data, error } = await getSupabaseAdmin()
    .storage.from(bucket)
    .createSignedUrls(paths, expiresInSeconds);
  if (error) {
    console.error("[storage] createSignedUrls failed:", error.message);
    return paths.map((path) => ({ path, signedUrl: null }));
  }
  return (data ?? []).map((entry, index) => ({
    path: entry.path ?? paths[index] ?? "",
    signedUrl: entry.signedUrl ?? null,
  }));
}

export async function removeObjects(
  bucket: StorageBucket,
  paths: string[],
): Promise<void> {
  if (paths.length === 0) return;
  const { error } = await getSupabaseAdmin().storage.from(bucket).remove(paths);
  if (error) {
    console.error("[storage] remove failed:", error.message);
  }
}
