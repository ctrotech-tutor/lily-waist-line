import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Camera } from "lucide-react";

import { getPublishedPhotos } from "@/features/photos/queries";
import { ROUTE_BUILDERS, ROUTES } from "@/lib/config/routes";

export const metadata: Metadata = {
  title: "Customer photos",
  description:
    "Real fit photos from verified Lily Waist Line customers, shared after delivery and reviewed before publishing.",
};

export const dynamic = "force-dynamic";

/** Public wall of verified-buyer fit photos. */
export default async function GalleryPage() {
  const photos = await getPublishedPhotos(undefined, 60);

  return (
    <div className="space-y-10">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-rose-700">
          Customer photos
        </p>
        <h1 className="font-serif text-3xl tracking-tight text-neutral-950 sm:text-4xl">
          Worn by customers like you
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-neutral-500">
          Every photo here comes from a delivered order and was reviewed by our team before
          publishing. Tap a photo to shop the trainer.
        </p>
      </div>

      {photos.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-16 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-neutral-100 text-neutral-400">
            <Camera className="size-7" aria-hidden />
          </span>
          <div className="space-y-1.5">
            <h2 className="font-serif text-2xl text-neutral-950">The wall is waiting for its first fits</h2>
            <p className="mx-auto max-w-sm text-sm text-neutral-500">
              Delivered customers can share a fit photo from their order page. Order yours, wear
              it, and this wall could have your first entry.
            </p>
          </div>
          <Link
            href={ROUTES.SHOP}
            className="text-sm font-semibold text-rose-700 underline-offset-4 hover:underline"
          >
            Shop waist trainers
          </Link>
        </div>
      ) : (
        <div className="columns-2 gap-4 sm:columns-3 [&_figure]:mb-4">
          {photos.map((photo) => (
            <figure
              key={photo.id}
              className="break-inside-avoid overflow-hidden rounded-2xl border border-neutral-200 bg-white"
            >
              <div className="relative aspect-[4/5] w-full">
                <Image src={photo.imageUrl} alt={photo.caption ?? photo.productName} fill sizes="(max-width: 640px) 50vw, 33vw" className="object-cover" />
              </div>
              <figcaption className="px-4 py-3">
                {photo.caption && (
                  <p className="text-sm leading-relaxed text-neutral-700">{photo.caption}</p>
                )}
                <p className="mt-1 text-xs text-neutral-400">
                  {photo.authorName} · Verified buyer
                </p>
                {photo.productSlug && (
                  <Link
                    href={ROUTE_BUILDERS.product(photo.productId, photo.productSlug)}
                    className="mt-1.5 block truncate text-sm font-medium text-rose-700 underline-offset-4 hover:underline"
                  >
                    {photo.productName}
                  </Link>
                )}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
