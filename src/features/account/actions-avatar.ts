"use server";

import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/lib/auth";
import { ROUTES } from "@/lib/config/routes";
import prisma from "@/lib/db/prisma";
import { getRequestMeta, writeAuditLog } from "@/lib/security";
import {
  avatarPath,
  getPublicUrl,
  removeObjects,
  STORAGE_BUCKETS,
  uploadObject,
} from "@/lib/storage/service";

/**
 * Avatar upload/remove. Uses a dedicated FormData action (files can't go
 * through the JSON-based withUserAction wrapper).
 * Files land in the public `user-avatars` bucket at `avatars/{uid}/…`;
 * the DB stores both the public URL and the storage path.
 */

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;

export interface AvatarActionResult {
  success: boolean;
  avatarUrl?: string | null;
  error?: string;
}

export async function updateAvatarAction(formData: FormData): Promise<AvatarActionResult> {
  try {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: "Please log in to continue." };
    if (!user.emailVerified) {
      return { success: false, error: "Please verify your email before uploading an avatar." };
    }

    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return { success: false, error: "Please choose an image file." };
    }
    if (!(ALLOWED_TYPES as readonly string[]).includes(file.type)) {
      return { success: false, error: "Images must be JPEG, PNG, WebP, or GIF." };
    }
    if (file.size > MAX_AVATAR_BYTES) {
      return { success: false, error: "Image must be 2 MB or smaller." };
    }

    const path = avatarPath(user.id, file.name);
    const body = Buffer.from(await file.arrayBuffer());
    await uploadObject(STORAGE_BUCKETS.userAvatars, path, body, file.type);

    const avatarUrl = getPublicUrl(STORAGE_BUCKETS.userAvatars, path);
    await prisma.user.update({
      where: { id: user.id },
      data: { avatarUrl, avatarStoragePath: path },
    });

    if (user.avatarStoragePath && user.avatarStoragePath !== path) {
      await removeObjects(STORAGE_BUCKETS.userAvatars, [user.avatarStoragePath]).catch(
        () => undefined,
      );
    }

    const meta = await getRequestMeta();
    await writeAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "account.avatar.update",
      entity: "User",
      entityId: user.id,
      ...meta,
    });

    revalidatePath(ROUTES.ACCOUNT);
    return { success: true, avatarUrl };
  } catch (error) {
    console.error("[account] avatar upload failed:", error);
    return { success: false, error: "We couldn't upload your avatar. Please try again." };
  }
}

export async function deleteAvatarAction(): Promise<AvatarActionResult> {
  try {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: "Please log in to continue." };

    if (user.avatarStoragePath) {
      await removeObjects(STORAGE_BUCKETS.userAvatars, [user.avatarStoragePath]).catch(
        () => undefined,
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { avatarUrl: null, avatarStoragePath: null },
    });

    const meta = await getRequestMeta();
    await writeAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "account.avatar.delete",
      entity: "User",
      entityId: user.id,
      ...meta,
    });

    revalidatePath(ROUTES.ACCOUNT);
    return { success: true, avatarUrl: null };
  } catch (error) {
    console.error("[account] avatar delete failed:", error);
    return { success: false, error: "We couldn't remove your avatar. Please try again." };
  }
}
