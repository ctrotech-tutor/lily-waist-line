"use client";

import * as React from "react";
import Image from "next/image";
import { Package } from "lucide-react";

import { cn } from "@/lib/utils";

import type { ProductImageSummary } from "../types";

interface ProductGalleryProps {
  images: ProductImageSummary[];
  productName: string;
}

/** Product image gallery with thumbnail rail. */
export function ProductGallery({ images, productName }: ProductGalleryProps) {
  const [selectedIndex, setSelectedIndex] = React.useState(0);
  const selected = images[selectedIndex] ?? images[0];

  if (!selected) {
    return (
      <div className="flex aspect-[4/5] w-full items-center justify-center rounded-2xl bg-neutral-100 text-neutral-300">
        <Package className="size-16" aria-hidden />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-neutral-100">
        <Image
          key={selected.id}
          src={selected.url}
          alt={selected.altText ?? productName}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover"
        />
      </div>

      {images.length > 1 && (
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Product images">
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              role="tab"
              aria-selected={index === selectedIndex}
              aria-label={`View image ${index + 1}`}
              onClick={() => setSelectedIndex(index)}
              className={cn(
                "relative size-20 overflow-hidden rounded-xl bg-neutral-100 transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600",
                index === selectedIndex
                  ? "ring-2 ring-rose-700"
                  : "ring-1 ring-neutral-200 hover:ring-neutral-300",
              )}
            >
              <Image
                src={image.url}
                alt=""
                fill
                sizes="80px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
