"use server";

import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/lib/auth";
import { ROUTES } from "@/lib/config/routes";
import prisma from "@/lib/db/prisma";
import { checkUploadRateLimit, getRequestMeta, writeAuditLog } from "@/lib/security";
import {
  customerPhotoPath,
  getPublicUrl,
  STORAGE_BUCKETS,
  uploadObject,
} from "@/lib/storage/service";

/**
 * Customer fit-photo upload (dedicated FormData action, like payment
 * proofs). Only delivered orders qualify, so every photo on the wall is
 * from a verified buyer. Photos start unpublished pending admin review.
 * Public product-images bucket; the row stores the public URL.
 */

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;

export interface UploadPhotoResult {
  success: boolean;
  error?: string;
}

function displayName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Customer";
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1].charAt(0).toUpperCase()}.`;
}

export async function uploadCustomerPhotoAction(
  formData: FormData,
): Promise<UploadPhotoResult> {
  try {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: "Please sign in to share a photo." };
    if (!user.emailVerified) {
      return { success: false, error: "Please verify your email before uploading a photo." };
    }

    const rate = await checkUploadRateLimit(user.id).catch(() => ({ allowed: true }));
    if (!rate.allowed) {
      return { success: false, error: "Too many uploads for now. Please try again later." };
    }

    const orderId = String(formData.get("orderId") ?? "");
    const productId = String(formData.get("productId") ?? "");
    const captionRaw = String(formData.get("caption") ?? "").trim();
    const file = formData.get("file");

    if (!orderId || !productId) return { success: false, error: "Missing order reference." };
    if (!(file instanceof File) || file.size === 0) {
      return { success: false, error: "Please choose a photo to share." };
    }
    if (!(ALLOWED_TYPES as readonly string[]).includes(file.type)) {
      return { success: false, error: "Photo must be a JPEG, PNG, WebP, or GIF image." };
    }
    if (file.size > MAX_PHOTO_BYTES) {
      return { success: false, error: "Photo must be 5 MB or smaller." };
    }
    if (captionRaw.length > 200) {
      return { success: false, error: "Caption is too long. Keep it under 200 characters." };
    }

    const order = (await prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        userId: true,
        fulfillmentStatus: true,
        orderItems: { select: { productId: true } },
      },
    })) as unknown as {
      id: string;
      userId: string;
      fulfillmentStatus: string;
      orderItems: Array<{ productId: string }>;
    } | null;

    if (!order) return { success: false, error: "Order not found." };
    if (order.userId !== user.id && user.role !== "ADMIN") {
      return { success: false, error: "You don't have access to this order." };
    }
    if (order.fulfillmentStatus !== "DELIVERED") {
      return {
        success: false,
        error: "Photos open once your order is delivered. We cannot wait to see the fit.",
      };
    }
    if (!order.orderItems.some((item) => item.productId === productId)) {
      return { success: false, error: "That trainer is not on this order." };
    }

    const storagePath = customerPhotoPath(user.id, file.name);
    const body = Buffer.from(await file.arrayBuffer());
    await uploadObject(STORAGE_BUCKETS.productImages, storagePath, body, file.type);
    const imageUrl = getPublicUrl(STORAGE_BUCKETS.productImages, storagePath);

    const photo = (await prisma.customerPhoto.create({
      data: {
        userId: user.id,
        productId,
        orderId: order.id,
        authorName: displayName(user.fullName),
        imageUrl,
        storagePath,
        caption: captionRaw || null,
        isPublished: false,
      },
      select: { id: true },
    })) as unknown as { id: string };

    const meta = await getRequestMeta();
    await writeAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "photos.upload",
      entity: "CustomerPhoto",
      entityId: photo.id,
      after: { orderId: order.id, productId, fileName: file.name },
      ...meta,
    });

    revalidatePath(ROUTES.ADMIN_PHOTOS);
    return { success: true };
  } catch (error) {
    console.error("[photos] upload failed:", error);
    return { success: false, error: "We couldn't upload your photo. Please try again." };
  }
}
