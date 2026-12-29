import type { Metadata } from "next";

import { BundleAdminForm } from "@/features/admin/components/bundle-admin-form";
import { requireAdminPage } from "@/features/admin/guards";
import { getAdminBundles } from "@/features/admin/queries-bundles";
import { getCatalogProducts } from "@/features/catalog/queries";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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
      <div>
        <h1 className="font-serif text-3xl text-neutral-950">Bundles</h1>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-neutral-500">
          Create a set and take a percentage off whenever a customer has every piece in their
          cart. The discount shows automatically on product pages, in the cart, and at checkout.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>New bundle</CardTitle>
        </CardHeader>
        <CardContent>
          <BundleAdminForm mode="create" productOptions={productOptions} />
        </CardContent>
      </Card>

      {bundles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-12 text-center">
          <p className="font-medium text-neutral-900">No bundles yet</p>
          <p className="mt-1 text-sm text-neutral-500">
            Create your first set above, for example all three trainers at 10% off when taken
            together.
          </p>
        </div>
      ) : (
        bundles.map((bundle) => (
          <Card key={bundle.id}>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center gap-2.5">
                {bundle.name}
                <span
                  className={
                    bundle.isActive
                      ? "rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-900"
                      : "rounded-full bg-neutral-200 px-2.5 py-0.5 text-xs font-semibold text-neutral-600"
                  }
                >
                  {bundle.isActive ? "Active" : "Inactive"}
                </span>
                <span className="rounded-full bg-rose-700 px-2.5 py-0.5 text-xs font-semibold text-white">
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
