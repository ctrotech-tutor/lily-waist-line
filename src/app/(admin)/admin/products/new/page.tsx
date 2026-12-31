import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import { ProductForm } from "@/features/admin/components/product-form";
import { requireAdminPage } from "@/features/admin/guards";
import { ROUTES } from "@/lib/config/routes";

export const metadata: Metadata = { title: "New product" };
export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  await requireAdminPage();

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={ROUTES.ADMIN_PRODUCTS}
          className="inline-flex items-center gap-1 rounded-full border border-rose-700 bg-neutral-100 px-4 py-2 text-sm font-semibold text-rose-300 shadow-card transition-all duration-200 hover:-translate-y-px hover:bg-rose-900"
        >
          <ChevronLeft className="size-4" aria-hidden /> All products
        </Link>
        <h1 className="mt-4 font-serif text-4xl tracking-tight text-neutral-950">New product</h1>
      </div>
      <ProductForm mode="create" />
    </div>
  );
}
