import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import { ProductForm } from "@/features/admin/components/product-form";
import { requireAdminPage } from "@/features/admin/guards";
import { ROUTES } from "@/lib/config/routes";

export const metadata: Metadata = { title: "New product — Lily Waist Line Admin" };
export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  await requireAdminPage();

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={ROUTES.ADMIN_PRODUCTS}
          className="inline-flex items-center gap-1 text-sm font-medium text-rose-700 hover:underline"
        >
          <ChevronLeft className="size-4" aria-hidden /> All products
        </Link>
        <h1 className="mt-2 font-serif text-3xl text-neutral-950">New product</h1>
      </div>
      <ProductForm mode="create" />
    </div>
  );
}
