import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";

import { ProductForm } from "@/features/admin/components/product-form";
import { requireAdminPage } from "@/features/admin/guards";
import { getAdminProductById } from "@/features/admin/queries-products";
import { ROUTES } from "@/lib/config/routes";

export const metadata: Metadata = { title: "Edit product — Lily Waist Line Admin" };
export const dynamic = "force-dynamic";

interface EditProductPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditProductPage({ params }: EditProductPageProps) {
  const { id } = await params;
  await requireAdminPage();

  const product = await getAdminProductById(id).catch(() => null);
  if (!product) notFound();

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={ROUTES.ADMIN_PRODUCTS}
          className="inline-flex items-center gap-1 text-sm font-medium text-rose-700 hover:underline"
        >
          <ChevronLeft className="size-4" aria-hidden /> All products
        </Link>
        <h1 className="mt-2 font-serif text-3xl text-neutral-950">Edit product</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Slug <span className="font-medium text-neutral-800">/{product.slug}</span> ·{" "}
          {product.variants.length} variants · {product.totalStock} total stock
        </p>
      </div>
      <ProductForm mode="edit" initial={product} />
    </div>
  );
}
