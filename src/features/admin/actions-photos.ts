"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { ROUTE_BUILDERS, ROUTES } from "@/lib/config/routes";
import prisma from "@/lib/db/prisma";
import { ActionError, ERROR_CODES, withAdminAction } from "@/lib/security";
import { removeObjects, STORAGE_BUCKETS } from "@/lib/storage/service";

const setPublishedSchema = z.object({
  photoId: z.string().min(1, "Photo is required"),
  isPublished: z.boolean(),
});
const deletePhotoSchema = z.object({
  photoId: z.string().min(1, "Photo is required"),
});

type PhotoRef = { id: string; storagePath: string; product: { id: string; slug: string } | null };

async function findPhoto(photoId: string): Promise<PhotoRef | null> {
  return (await prisma.customerPhoto.findUnique({
    where: { id: photoId },
    select: {
      id: true,
      storagePath: true,
      product: { select: { id: true, slug: true } },
    },
  })) as unknown as PhotoRef | null;
}

function revalidatePhotoPaths(photo: PhotoRef) {
  revalidatePath(ROUTES.ADMIN_PHOTOS);
  revalidatePath(ROUTES.GALLERY);
  if (photo.product) {
    revalidatePath(ROUTE_BUILDERS.product(photo.product.id, photo.product.slug));
  }
}

/** Publish or hide a customer photo (moderation). */
export async function setPhotoPublishedAction(input: { photoId: string; isPublished: boolean }) {
  return withAdminAction(
    {
      schema: setPublishedSchema,
      data: input,
      audit: {
        action: input.isPublished ? "photos.publish" : "photos.hide",
        entity: "CustomerPhoto",
        entityId: input.photoId,
      },
    },
    async (_ctx, data) => {
      const photo = await findPhoto(data.photoId);
      if (!photo) throw new ActionError(ERROR_CODES.NOT_FOUND, "Photo not found.");
      await prisma.customerPhoto.update({
        where: { id: data.photoId },
        data: { isPublished: data.isPublished },
      });
      revalidatePhotoPaths(photo);
      return { photoId: data.photoId, isPublished: data.isPublished };
    },
  );
}

/** Delete a customer photo row and its stored image. */
export async function deletePhotoAction(input: { photoId: string }) {
  return withAdminAction(
    {
      schema: deletePhotoSchema,
      data: input,
      audit: { action: "photos.delete", entity: "CustomerPhoto", entityId: input.photoId },
    },
    async (_ctx, data) => {
      const photo = await findPhoto(data.photoId);
      if (!photo) throw new ActionError(ERROR_CODES.NOT_FOUND, "Photo not found.");
      await prisma.customerPhoto.delete({ where: { id: data.photoId } });
      await removeObjects(STORAGE_BUCKETS.productImages, [photo.storagePath]).catch((error) => {
        console.error("[photos] storage cleanup failed:", error);
      });
      revalidatePhotoPaths(photo);
      return { photoId: data.photoId };
    },
  );
}
