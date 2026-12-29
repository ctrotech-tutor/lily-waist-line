import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Camera } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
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
    <div className="space-y-12">
      <div className="max-w-2xl space-y-4">
        <p className="flex items-center gap-3 text-[0.7rem] font-bold uppercase tracking-[0.22em] text-rose-700">
          <span aria-hidden className="h-px w-8 bg-gold" />
          Customer photos
        </p>
        <h1 className="font-serif text-4xl leading-[1.08] tracking-tight text-neutral-950 sm:text-5xl">
          Worn by <em className="italic text-rose-800">customers</em> like you
        </h1>
        <p className="leading-relaxed text-neutral-600">
          Every photo here comes from a delivered order and was reviewed by our team before
          publishing. Tap a photo to shop the trainer.
        </p>
      </div>

      {photos.length === 0 ? (
        <div className="brand-sheen flex flex-col items-center gap-5 rounded-[2rem] border border-rose-100 bg-gradient-to-br from-white to-blush/50 px-6 py-16 text-center shadow-soft">
          <span className="flex size-16 items-center justify-center rounded-full bg-rose-100 text-rose-800">
            <Camera className="size-7" aria-hidden />
          </span>
          <div className="space-y-2">
            <h2 className="font-serif text-3xl tracking-tight text-neutral-950">
              The wall is waiting for its first fits
            </h2>
            <p className="mx-auto max-w-sm text-sm leading-relaxed text-neutral-500">
              Delivered customers can share a fit photo from their order page. Order yours,
              wear it, and this wall could have your first entry.
            </p>
          </div>
          <Link href={ROUTES.SHOP} className={buttonVariants({ size: "lg" })}>
            Shop waist trainers <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      ) : (
        <>
          <div className="columns-2 gap-5 lg:columns-3 [&_figure]:mb-5">
            {photos.map((photo) => (
              <figure
                key={photo.id}
                className="group break-inside-avoid overflow-hidden rounded-[1.5rem] border border-neutral-200/80 bg-white shadow-card transition-shadow duration-300 hover:shadow-lift"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden">
                  <Image
                    src={photo.imageUrl}
                    alt={photo.caption ?? photo.productName}
                    fill
                    sizes="(max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <figcaption className="px-5 py-4">
                  {photo.caption && (
                    <p className="text-sm leading-relaxed text-neutral-700">{photo.caption}</p>
                  )}
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-neutral-500">
                    <BadgeCheck className="size-3.5 text-gold" aria-hidden />
                    {photo.authorName} · Verified buyer
                  </p>
                  {photo.productSlug && (
                    <Link
                      href={ROUTE_BUILDERS.product(photo.productId, photo.productSlug)}
                      className="mt-2 block truncate text-sm font-semibold text-rose-800 underline-offset-4 hover:underline"
                    >
                      {photo.productName}
                    </Link>
                  )}
                </figcaption>
              </figure>
            ))}
          </div>

          <div className="brand-sheen flex flex-col items-start justify-between gap-5 overflow-hidden rounded-[2rem] bg-rose-950 px-7 py-9 text-white shadow-lift sm:flex-row sm:items-center sm:px-10">
            <div className="space-y-1.5">
              <h2 className="font-serif text-2xl tracking-tight sm:text-3xl">
                Your fit could be <em className="italic text-gold-soft">here next</em>
              </h2>
              <p className="max-w-md text-sm leading-relaxed text-rose-100/80">
                Order yours, wear it your way, then share a photo from your order page once it
                is delivered.
              </p>
            </div>
            <Link
              href={ROUTES.SHOP}
              className={buttonVariants({ size: "lg" })}
            >
              Shop trainers <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
