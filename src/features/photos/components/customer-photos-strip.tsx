import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Camera } from "lucide-react";

import { getPublishedPhotos } from "@/features/photos/queries";
import { ROUTES } from "@/lib/config/routes";

/** "Worn by customers" strip on product pages. Renders nothing when empty. */
export async function CustomerPhotosStrip({ productId }: { productId: string }) {
  const photos = await getPublishedPhotos(productId, 8);
  if (photos.length === 0) return null;

  return (
    <section aria-label="Customer photos" className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <h2 className="flex items-center gap-2 font-serif text-2xl tracking-tight text-neutral-950">
          <Camera className="size-5 text-rose-700" aria-hidden />
          Worn by customers
        </h2>
        <Link
          href={ROUTES.GALLERY}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-rose-700 underline-offset-4 hover:underline"
        >
          See the wall <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
      <div className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-2">
        {photos.map((photo) => (
          <Link key={photo.id} href={ROUTES.GALLERY} className="group shrink-0" aria-label={`Photo by ${photo.authorName}`}>
            <Image
              src={photo.imageUrl}
              alt={photo.caption ?? `Customer photo of ${photo.productName}`}
              width={160}
              height={200}
              sizes="144px"
              className="aspect-[4/5] w-36 rounded-2xl bg-blush object-cover transition-transform group-hover:scale-[1.02]"
            />
            <span className="mt-1.5 block max-w-36 truncate text-xs text-neutral-500">
              {photo.authorName}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
