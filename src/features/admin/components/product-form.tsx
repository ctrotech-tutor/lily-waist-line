"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  createProductAction,
  updateProductAction,
  uploadProductImageAction,
} from "../actions-products";
import { PRODUCT_COMPRESSIONS, PRODUCT_SIZES, PRODUCT_STATUSES } from "../schemas";
import type { AdminProductDetail } from "../queries-products";

interface ProductFormProps {
  mode: "create" | "edit";
  initial?: AdminProductDetail;
}

interface PendingImage {
  url: string;
  storagePath: string;
}

const selectClassName =
  "h-11 w-full rounded-2xl border border-neutral-300 bg-neutral-100 px-3.5 text-sm font-medium shadow-sm transition-all hover:border-rose-300 focus-visible:border-rose-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-400/30";

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

async function uploadImage(file: File): Promise<PendingImage | null> {
  const formData = new FormData();
  formData.append("file", file);
  const result = await uploadProductImageAction(formData);
  if (!result.success || !result.url || !result.storagePath) {
    toast.error(result.error ?? "Upload failed.");
    return null;
  }
  return { url: result.url, storagePath: result.storagePath };
}

/**
 * Product create/edit form (legacy fields): basics, status, size ×
 * compression matrix, total-stock redistribution, per-size price
 * overrides, and main/gallery/per-size variant images with uploads.
 */
export function ProductForm({ mode, initial }: ProductFormProps) {
  const router = useRouter();
  const isEdit = mode === "edit" && initial;

  const [name, setName] = React.useState(initial?.name ?? "");
  const [shortDescription, setShortDescription] = React.useState(initial?.shortDescription ?? "");
  const [description, setDescription] = React.useState(initial?.description ?? "");
  const [basePrice, setBasePrice] = React.useState(
    initial ? String(initial.basePrice) : "",
  );
  const [compareAtPrice, setCompareAtPrice] = React.useState(
    initial?.compareAtPrice != null ? String(initial.compareAtPrice) : "",
  );
  const [status, setStatus] = React.useState(initial?.status ?? "DRAFT");
  const [sizes, setSizes] = React.useState<string[]>(
    initial && initial.variants.length > 0
      ? unique(initial.variants.map((v) => v.size))
      : ["S", "M", "L", "XL"],
  );
  const [compressions, setCompressions] = React.useState<string[]>(
    initial && initial.variants.length > 0
      ? unique(initial.variants.map((v) => v.compressionLevel))
      : ["MEDIUM"],
  );
  const [stockTotal, setStockTotal] = React.useState(
    initial ? String(initial.totalStock) : "0",
  );
  const [perSizePrice, setPerSizePrice] = React.useState<Record<string, string>>(() => {
    const record: Record<string, string> = {};
    if (initial) {
      for (const variant of initial.variants) {
        if (variant.price != null && record[variant.size] === undefined) {
          record[variant.size] = String(variant.price);
        }
      }
    }
    return record;
  });

  const existingMain = initial?.images.find((img) => img.imageType === "main") ?? null;
  const existingGallery = initial?.images.filter((img) => img.imageType === "gallery") ?? [];
  const existingVariantImageBySize = React.useMemo(() => {
    const map: Record<string, { id: string; url: string }> = {};
    if (!initial) return map;
    const sizeByVariant = new Map(initial.variants.map((v) => [v.id, v.size]));
    for (const image of initial.images) {
      if (image.imageType === "variant" && image.variantId) {
        const size = sizeByVariant.get(image.variantId);
        if (size && !map[size]) map[size] = { id: image.id, url: image.url };
      }
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial?.id]);

  const [mainImage, setMainImage] = React.useState<PendingImage | null>(null);
  const [removedMain, setRemovedMain] = React.useState(false);
  const [newGallery, setNewGallery] = React.useState<PendingImage[]>([]);
  const [removedImageIds, setRemovedImageIds] = React.useState<string[]>([]);
  const [variantUploads, setVariantUploads] = React.useState<Record<string, PendingImage>>({});
  const [clearedVariantSizes, setClearedVariantSizes] = React.useState<string[]>([]);
  const [uploadingSlot, setUploadingSlot] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const toggleInList = (list: string[], setter: (v: string[]) => void, value: string) => {
    setter(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  };

  const handleUpload = async (
    slot: string,
    file: File | undefined,
    apply: (image: PendingImage) => void,
  ) => {
    if (!file) return;
    setUploadingSlot(slot);
    try {
      const image = await uploadImage(file);
      if (image) apply(image);
    } finally {
      setUploadingSlot(null);
    }
  };

  const parsePrice = (value: string): number | null => {
    if (value.trim() === "") return null;
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;

    const price = parsePrice(basePrice);
    if (price === null) {
      toast.error("Enter a valid base price.");
      return;
    }
    const compare = compareAtPrice.trim() === "" ? null : parsePrice(compareAtPrice);
    if (compareAtPrice.trim() !== "" && compare === null) {
      toast.error("Enter a valid compare-at price or leave it empty.");
      return;
    }
    if (sizes.length === 0 || compressions.length === 0) {
      toast.error("Select at least one size and one compression level.");
      return;
    }
    const stock = Number.parseInt(stockTotal, 10);
    if (!Number.isInteger(stock) || stock < 0) {
      toast.error("Enter a whole-number total stock.");
      return;
    }

    const variantPrices: Record<string, number> = {};
    for (const size of sizes) {
      const raw = perSizePrice[size];
      if (raw !== undefined && raw.trim() !== "") {
        const parsed = parsePrice(raw);
        if (parsed === null) {
          toast.error(`Invalid price override for size ${size}.`);
          return;
        }
        variantPrices[size] = parsed;
      }
    }

    setSaving(true);
    try {
      if (!isEdit) {
        const result = await createProductAction({
          name: name.trim(),
          shortDescription: shortDescription.trim(),
          description: description.trim(),
          basePrice: price,
          compareAtPrice: compare,
          sizes: sizes as (typeof PRODUCT_SIZES)[number][],
          compressionLevels: compressions as (typeof PRODUCT_COMPRESSIONS)[number][],
          variantPrices,
          stockQuantity: stock,
          status: status as (typeof PRODUCT_STATUSES)[number],
          mainImage: mainImage ? { ...mainImage, sortOrder: 0 } : undefined,
          imageUrls: newGallery.map((image, index) => ({ ...image, sortOrder: index + 1 })),
          variantImages: Object.fromEntries(
            Object.entries(variantUploads).map(([size, image]) => [size, image]),
          ),
        });
        if (!result.success) {
          toast.error(result.error);
          return;
        }
        toast.success("Product created.");
        router.push("/admin/products");
        router.refresh();
        return;
      }

      const variantImages: Record<
        string,
        { url: string; storagePath: string; existing: boolean } | null
      > = {};
      for (const [size, image] of Object.entries(variantUploads)) {
        variantImages[size] = { ...image, existing: false };
      }
      for (const size of clearedVariantSizes) {
        variantImages[size] = null;
      }

      const imageIdsToRemove = [...removedImageIds];
      if (removedMain && existingMain) imageIdsToRemove.push(existingMain.id);

      const result = await updateProductAction({
        productId: initial.id,
        name: name.trim(),
        shortDescription: shortDescription.trim(),
        description: description.trim(),
        basePrice: price,
        compareAtPrice: compare,
        status: status as (typeof PRODUCT_STATUSES)[number],
        sizes: sizes as (typeof PRODUCT_SIZES)[number][],
        compressionLevels: compressions as (typeof PRODUCT_COMPRESSIONS)[number][],
        stockQuantity: stock,
        variantPrices,
        mainImage: mainImage ? { ...mainImage, sortOrder: 0 } : undefined,
        imageUrls: newGallery.map((image, index) => ({ ...image, sortOrder: index + 1 })),
        imageIdsToRemove,
        variantImages,
      });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Product saved.");
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const busy = saving || uploadingSlot !== null;

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <section className="space-y-5 rounded-[1.5rem] border border-rose-800/80 bg-neutral-100 p-6 shadow-soft">
        <h2 className="font-serif text-2xl tracking-tight text-neutral-950">Basics</h2>
        <div className="space-y-1.5">
          <Label htmlFor="product-name">Name</Label>
          <Input id="product-name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={200} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="product-short">Short description</Label>
          <Input id="product-short" value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} maxLength={500} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="product-description">Description</Label>
          <textarea
            id="product-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={5}
            maxLength={10000}
            className="w-full rounded-2xl border border-neutral-300 bg-neutral-100 px-4 py-3 text-sm leading-relaxed shadow-sm transition-all placeholder:text-neutral-500 hover:border-rose-300 focus-visible:border-rose-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-400/30"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="product-price">Base price ($)</Label>
            <Input id="product-price" inputMode="decimal" value={basePrice} onChange={(e) => setBasePrice(e.target.value)} required placeholder="59.99" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="product-compare">Compare-at price ($, optional)</Label>
            <Input id="product-compare" inputMode="decimal" value={compareAtPrice} onChange={(e) => setCompareAtPrice(e.target.value)} placeholder="79.99" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="product-status">Status</Label>
            <select id="product-status" value={status} onChange={(e) => setStatus(e.target.value)} className={selectClassName}>
              {PRODUCT_STATUSES.map((option) => (
                <option key={option} value={option}>
                  {option.charAt(0) + option.slice(1).toLowerCase()}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="space-y-5 rounded-[1.5rem] border border-rose-800/80 bg-neutral-100 p-6 shadow-soft">
        <h2 className="font-serif text-2xl tracking-tight text-neutral-950">Variants &amp; inventory</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <fieldset>
            <legend className="text-sm font-semibold text-neutral-900">Sizes</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {PRODUCT_SIZES.map((size) => (
                <label key={size} className="flex cursor-pointer items-center gap-1.5 rounded-full border border-neutral-300 bg-neutral-100 px-3.5 py-2 text-sm font-medium shadow-sm transition-all hover:border-rose-300 hover:bg-rose-900/70 has-checked:border-rose-700 has-checked:bg-rose-900 has-checked:text-rose-950">
                  <input
                    type="checkbox"
                    checked={sizes.includes(size)}
                    onChange={() => toggleInList(sizes, setSizes, size)}
                    className="accent-rose-700"
                  />
                  {size}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="text-sm font-semibold text-neutral-900">Compression levels</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {PRODUCT_COMPRESSIONS.map((level) => (
                <label key={level} className="flex cursor-pointer items-center gap-1.5 rounded-full border border-neutral-300 bg-neutral-100 px-3.5 py-2 text-sm font-medium shadow-sm transition-all hover:border-rose-300 hover:bg-rose-900/70 has-checked:border-rose-700 has-checked:bg-rose-900 has-checked:text-rose-950">
                  <input
                    type="checkbox"
                    checked={compressions.includes(level)}
                    onChange={() => toggleInList(compressions, setCompressions, level)}
                    className="accent-rose-700"
                  />
                  {level.charAt(0) + level.slice(1).toLowerCase()}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="product-stock">Total stock across all variants</Label>
            <Input id="product-stock" inputMode="numeric" value={stockTotal} onChange={(e) => setStockTotal(e.target.value)} required />
            <p className="text-xs leading-relaxed text-neutral-500">
              Split evenly across the {sizes.length * compressions.length} selected
              variant{sizes.length * compressions.length === 1 ? "" : "s"}.
              {isEdit ? " Changing stock is blocked while shoppers are checking out." : ""}
            </p>
          </div>
          <div className="space-y-1.5">
            <Label>Per-size price overrides ($, optional)</Label>
            <div className="grid grid-cols-2 gap-2">
              {PRODUCT_SIZES.map((size) => (
                <div key={size} className="flex items-center gap-2">
                  <span className="w-8 text-sm text-neutral-500">{size}</span>
                  <Input
                    aria-label={`Price for size ${size}`}
                    inputMode="decimal"
                    value={perSizePrice[size] ?? ""}
                    onChange={(e) =>
                      setPerSizePrice((prev) => ({ ...prev, [size]: e.target.value }))
                    }
                    placeholder="base"
                    disabled={!sizes.includes(size)}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-2 border-t border-neutral-100 pt-4">
          <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-neutral-500">Per-size variant images (optional)</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {sizes.map((size) => {
              const upload = variantUploads[size];
              const existing = !upload && !clearedVariantSizes.includes(size)
                ? existingVariantImageBySize[size]
                : undefined;
              return (
                <div key={size} className="flex items-center gap-3 rounded-2xl border border-rose-800 bg-blush/40 px-3 py-2.5">
                  {(upload || existing) && (
                    <Image
                      src={upload?.url ?? existing?.url ?? ""}
                      alt=""
                      width={40}
                      height={40}
                      className="size-10 rounded-xl object-cover ring-1 ring-rose-100"
                    />
                  )}
                  <span className="min-w-0 flex-1 text-sm text-neutral-600">
                    Size {size}
                    {existing && !upload ? " · current image" : ""}
                  </span>
                  <label className="cursor-pointer rounded-full bg-neutral-100 px-3.5 py-1.5 text-sm font-semibold text-rose-300 shadow-sm ring-1 ring-rose-200 transition-all hover:bg-rose-900">
                    {uploadingSlot === `variant-${size}` ? (
                      <Loader2 className="animate-spin" aria-hidden />
                    ) : (
                      "Upload"
                    )}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                      disabled={busy}
                      onChange={(e) =>
                        void handleUpload(`variant-${size}`, e.target.files?.[0], (image) => {
                          setVariantUploads((prev) => ({ ...prev, [size]: image }));
                          setClearedVariantSizes((prev) => prev.filter((s) => s !== size));
                        })
                      }
                    />
                  </label>
                  {(upload || existing) && (
                    <button
                      type="button"
                      aria-label={`Remove variant image for size ${size}`}
                      className="text-neutral-500 transition-colors hover:text-rose-300"
                      onClick={() => {
                        setVariantUploads((prev) =>
                          Object.fromEntries(
                            Object.entries(prev).filter(([key]) => key !== size),
                          ),
                        );
                        if (existingVariantImageBySize[size]) {
                          setClearedVariantSizes((prev) =>
                            prev.includes(size) ? prev : [...prev, size],
                          );
                        }
                      }}
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="space-y-5 rounded-[1.5rem] border border-rose-800/80 bg-neutral-100 p-6 shadow-soft">
        <h2 className="font-serif text-2xl tracking-tight text-neutral-950">Images</h2>
        <div className="flex flex-wrap items-start gap-4">
          <div className="space-y-2">
            <Label>Main image</Label>
            <div className="flex items-center gap-3">
              {(mainImage || (existingMain && !removedMain)) && (
                <Image
                  src={mainImage?.url ?? existingMain?.url ?? ""}
                  alt="Main product"
                  width={96}
                  height={96}
                  className="size-24 rounded-2xl object-cover shadow-card ring-1 ring-rose-100"
                />
              )}
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-neutral-300 bg-neutral-100 px-4 py-2.5 text-sm font-semibold shadow-sm transition-all hover:-translate-y-px hover:border-rose-300 hover:bg-rose-900">
                {uploadingSlot === "main" ? (
                  <Loader2 className="animate-spin" aria-hidden />
                ) : (
                  <ImagePlus className="size-4" aria-hidden />
                )}
                {mainImage || existingMain ? "Replace" : "Upload main"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  disabled={busy}
                  onChange={(e) =>
                    void handleUpload("main", e.target.files?.[0], (image) => {
                      setMainImage(image);
                      setRemovedMain(false);
                    })
                  }
                />
              </label>
              {(mainImage || (existingMain && !removedMain)) && (
                <button
                  type="button"
                  className="text-sm font-semibold text-rose-300 underline-offset-4 hover:underline"
                  onClick={() => {
                    setMainImage(null);
                    if (existingMain) setRemovedMain(true);
                  }}
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Gallery images</Label>
          <div className="flex flex-wrap items-center gap-3">
            {existingGallery
              .filter((image) => !removedImageIds.includes(image.id))
              .map((image) => (
                <span key={image.id} className="relative">
                  <Image src={image.url} alt="" width={80} height={80} className="size-20 rounded-2xl object-cover shadow-card ring-1 ring-rose-100" />
                  <button
                    type="button"
                    aria-label="Remove gallery image"
                    className="absolute -right-1.5 -top-1.5 flex size-6 items-center justify-center rounded-full bg-rose-950 p-1 text-white shadow-soft transition-colors hover:bg-rose-800"
                    onClick={() =>
                      setRemovedImageIds((prev) => [...prev, image.id])
                    }
                  >
                    <X className="size-3.5" aria-hidden />
                  </button>
                </span>
              ))}
            {newGallery.map((image, index) => (
              <span key={`${image.storagePath}-${index}`} className="relative">
                <Image src={image.url} alt="" width={80} height={80} className="size-20 rounded-2xl object-cover shadow-card ring-1 ring-rose-100" />
                <button
                  type="button"
                  aria-label="Remove gallery image"
                  className="absolute -right-1.5 -top-1.5 flex size-6 items-center justify-center rounded-full bg-rose-950 p-1 text-white shadow-soft transition-colors hover:bg-rose-800"
                  onClick={() =>
                    setNewGallery((prev) => prev.filter((_, i) => i !== index))
                  }
                >
                  <X className="size-3.5" aria-hidden />
                </button>
              </span>
            ))}
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-dashed border-rose-300 bg-blush/40 px-4 py-3 text-sm font-semibold text-rose-200 transition-all hover:border-rose-500 hover:bg-rose-900">
              {uploadingSlot === "gallery" ? (
                <Loader2 className="animate-spin" aria-hidden />
              ) : (
                <ImagePlus className="size-4" aria-hidden />
              )}
              Add gallery image
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                disabled={busy}
                onChange={(e) =>
                  void handleUpload("gallery", e.target.files?.[0], (image) =>
                    setNewGallery((prev) => [...prev, image]),
                  )
                }
              />
            </label>
          </div>
        </div>
      </section>

      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>
          {saving && <Loader2 className="animate-spin" aria-hidden />}
          {isEdit ? "Save changes" : "Create product"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => router.push("/admin/products")}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
