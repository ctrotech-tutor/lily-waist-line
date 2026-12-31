import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";

import { ProductForm } from "@/features/admin/components/product-form";
import { requireAdminPage } from "@/features/admin/guards";
import { getAdminProductById } from "@/features/admin/queries-products";
import { ROUTES } from "@/lib/config/routes";

export const metadata: Metadata = { title: "Edit product" };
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
          className="inline-flex items-center gap-1 rounded-full border border-rose-700 bg-neutral-100 px-4 py-2 text-sm font-semibold text-rose-300 shadow-card transition-all duration-200 hover:-translate-y-px hover:bg-rose-900"
        >
          <ChevronLeft className="size-4" aria-hidden /> All products
        </Link>
        <h1 className="mt-4 font-serif text-4xl tracking-tight text-neutral-950">Edit product</h1>
        <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-neutral-500">
          <span>Slug</span>
          <span className="rounded-full bg-rose-950 px-3 py-1 font-mono text-xs font-bold text-white shadow-sm">/{product.slug}</span>
          <span>{product.variants.length} variants</span>
          <span aria-hidden>·</span>
          <span>{product.totalStock} total stock</span>
        </p>
      </div>
      <ProductForm mode="edit" initial={product} />
    </div>
  );
}
