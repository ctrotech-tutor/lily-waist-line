import type { Metadata } from "next";
import { Gift } from "lucide-react";

import { BundleAdminForm } from "@/features/admin/components/bundle-admin-form";
import { requireAdminPage } from "@/features/admin/guards";
import { getAdminBundles } from "@/features/admin/queries-bundles";
import { getCatalogProducts } from "@/features/catalog/queries";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AdminEmptyState, AdminPageHeader } from "@/features/admin/components/admin-kit";

export const metadata: Metadata = { title: "Admin bundles" };
export const dynamic = "force-dynamic";

/** Bundle management: sets with a percentage discount when complete in cart. */
export default async function AdminBundlesPage() {
  await requireAdminPage();

  const [bundles, catalog] = await Promise.all([
    getAdminBundles().catch(() => []),
    getCatalogProducts({ sort: "featured", page: 1, pageSize: 48 }).catch(() => null),
  ]);
  const productOptions = (catalog?.products ?? []).map((product) => ({
    id: product.id,
    name: product.name,
  }));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Merchandising"
        title="Bundles"
        description="Create a set and take a percentage off whenever a customer has every piece in their cart. The discount shows automatically on product pages, in the cart, and at checkout."
      />

      <Card className="border-rose-100/80 shadow-soft">
        <CardHeader>
          <CardTitle className="flex items-center gap-3 tracking-tight">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-800">
              <Gift className="size-4.5" aria-hidden />
            </span>
            New bundle
          </CardTitle>
        </CardHeader>
        <CardContent>
          <BundleAdminForm mode="create" productOptions={productOptions} />
        </CardContent>
      </Card>

      {bundles.length === 0 ? (
        <AdminEmptyState
          icon={Gift}
          title="No bundles yet"
          description="Create your first set above, for example all three trainers at 10% off when taken together."
        />
      ) : (
        bundles.map((bundle) => (
          <Card key={bundle.id} className="border-rose-100/80 shadow-card">
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center gap-2.5">
                {bundle.name}
                <span
                  className={
                    bundle.isActive
                      ? "rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold text-emerald-950 ring-1 ring-emerald-300/70"
                      : "rounded-full bg-cream px-3 py-0.5 text-xs font-bold text-neutral-700 ring-1 ring-neutral-300/80"
                  }
                >
                  {bundle.isActive ? "Active" : "Inactive"}
                </span>
                <span className="rounded-full bg-rose-800 px-3 py-0.5 text-xs font-bold text-white shadow-sm">
                  {bundle.discountPercent}% off the set
                </span>
              </CardTitle>
              <p className="text-xs text-neutral-500">
                /{bundle.slug} · {bundle.productNames.join(", ") || "No products"}
              </p>
            </CardHeader>
            <CardContent>
              <BundleAdminForm mode="edit" bundle={bundle} productOptions={productOptions} />
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
