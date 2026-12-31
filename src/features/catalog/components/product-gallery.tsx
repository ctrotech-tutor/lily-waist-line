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

/**
 * Product image gallery with a thumbnail tab rail. Full APG tabs
 * keyboard support: one tab stop, arrow keys move and select, Home and
 * End jump to the first and last image.
 */
export function ProductGallery({ images, productName }: ProductGalleryProps) {
  const [selectedIndex, setSelectedIndex] = React.useState(0);
  const tabRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const panelId = `product-gallery-panel-${uid}`;
  const selected = images[selectedIndex] ?? images[0];

  const selectImage = React.useCallback(
    (index: number, focus = false) => {
      const next = Math.max(0, Math.min(images.length - 1, index));
      setSelectedIndex(next);
      if (focus) tabRefs.current[next]?.focus();
    },
    [images.length],
  );

  const onTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = index >= images.length - 1 ? 0 : index + 1;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = index <= 0 ? images.length - 1 : index - 1;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = images.length - 1;
    }
    if (nextIndex === null) return;
    event.preventDefault();
    selectImage(nextIndex, true);
  };

  if (!selected) {
    return (
      <div className="flex aspect-[4/5] w-full items-center justify-center rounded-[2rem] bg-blush text-neutral-500 shadow-soft">
        <Package className="size-16" aria-hidden />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div
        id={panelId}
        role="tabpanel"
        aria-labelledby={`product-gallery-tab-${uid}-${selectedIndex}`}
        tabIndex={0}
        className="relative aspect-[4/5] w-full overflow-hidden rounded-[2rem] bg-blush shadow-soft"
      >
        <Image
          key={selected.id}
          src={selected.url}
          alt={selected.altText ?? productName}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="animate-fade-up object-cover [animation-duration:350ms]"
        />
      </div>

      {images.length > 1 && (
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Product images">
          {images.map((image, index) => (
            <button
              key={image.id}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              id={`product-gallery-tab-${uid}-${index}`}
              type="button"
              role="tab"
              aria-selected={index === selectedIndex}
              aria-controls={panelId}
              aria-label={`View image ${index + 1} of ${images.length}`}
              tabIndex={index === selectedIndex ? 0 : -1}
              onClick={() => selectImage(index)}
              onKeyDown={(event) => onTabKeyDown(event, index)}
              className={cn(
                "relative size-20 overflow-hidden rounded-2xl bg-blush shadow-card transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400",
                index === selectedIndex
                  ? "ring-2 ring-rose-400 ring-offset-2 ring-offset-porcelain"
                  : "ring-1 ring-neutral-200 hover:-translate-y-0.5 hover:ring-rose-300",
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
