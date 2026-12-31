import type { Metadata } from "next";
import { Camera } from "lucide-react";

import { PhotoModerationRow } from "@/features/admin/components/photo-moderation-row";
import { requireAdminPage } from "@/features/admin/guards";
import { getAdminPhotos } from "@/features/admin/queries-photos";
import { Card, CardContent } from "@/components/ui/card";
import { AdminEmptyState, AdminPageHeader } from "@/features/admin/components/admin-kit";

export const metadata: Metadata = { title: "Admin customer photos" };
export const dynamic = "force-dynamic";

/** Customer photo moderation: review pending uploads, publish or remove. */
export default async function AdminPhotosPage() {
  await requireAdminPage();
  const photos = await getAdminPhotos().catch(() => []);
  const pendingCount = photos.filter((photo) => !photo.isPublished).length;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Moderation"
        title="Customer photos"
        description={
          photos.length === 0
            ? "Photos delivered customers share appear here for review before they go on the wall."
            : `${pendingCount} awaiting review · ${photos.length - pendingCount} live`
        }
      />

      {photos.length === 0 ? (
        <AdminEmptyState
          icon={Camera}
          title="No customer photos yet"
          description="After an order is delivered, customers can share a fit photo from their order page."
        />
      ) : (
        <Card className="overflow-hidden border-rose-800/80 shadow-card">
          <CardContent className="p-0">
            <ul className="divide-y divide-rose-100/70">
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
