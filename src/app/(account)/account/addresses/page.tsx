import type { Metadata } from "next";

import { AddressManager } from "@/features/account/components/address-manager";
import { getUserAddresses } from "@/features/account/queries";
import { requireVerifiedUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Addresses — Lily Waist Line" };

export default async function AddressesPage() {
  const user = await requireVerifiedUser();
  const addresses = await getUserAddresses(user.id);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl text-neutral-950">Shipping addresses</h2>
        <p className="mt-1 text-sm text-neutral-500">
          Saved addresses speed up checkout. Your default address is pre-selected at checkout.
        </p>
      </div>

      <AddressManager addresses={addresses} />
    </div>
  );
}
