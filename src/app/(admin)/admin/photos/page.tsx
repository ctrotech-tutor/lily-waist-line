import type { Metadata } from "next";

import { PhotoModerationRow } from "@/features/admin/components/photo-moderation-row";
import { requireAdminPage } from "@/features/admin/guards";
import { getAdminPhotos } from "@/features/admin/queries-photos";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "Admin customer photos" };
export const dynamic = "force-dynamic";

/** Customer photo moderation: review pending uploads, publish or remove. */
export default async function AdminPhotosPage() {
  await requireAdminPage();
  const photos = await getAdminPhotos().catch(() => []);
  const pendingCount = photos.filter((photo) => !photo.isPublished).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl text-neutral-950">Customer photos</h1>
        <p className="mt-1 text-sm text-neutral-500">
          {photos.length === 0
            ? "Photos delivered customers share appear here for review before they go on the wall."
            : `${pendingCount} awaiting review · ${photos.length - pendingCount} live`}
        </p>
      </div>

      {photos.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-14 text-center">
          <p className="font-medium text-neutral-900">No customer photos yet</p>
          <p className="mt-1 text-sm text-neutral-500">
            After an order is delivered, customers can share a fit photo from their order page.
          </p>
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <ul className="divide-y divide-neutral-100">
              {photos.map((photo) => (
                <PhotoModerationRow key={photo.id} photo={photo} />
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
