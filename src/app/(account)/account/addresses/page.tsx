import type { Metadata } from "next";

import { AddressManager } from "@/features/account/components/address-manager";
import { getUserAddresses } from "@/features/account/queries";
import { requireVerifiedUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Addresses" };

export default async function AddressesPage() {
  const user = await requireVerifiedUser();
  const addresses = await getUserAddresses(user.id);

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <p className="flex items-center gap-3 text-[0.7rem] font-bold uppercase tracking-[0.22em] text-rose-700">
          <span aria-hidden className="h-px w-8 bg-gold" />
          Addresses
        </p>
        <div>
          <h2 className="font-serif text-3xl tracking-tight text-neutral-950 sm:text-4xl">
            Shipping <em className="italic text-rose-800">addresses</em>
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-neutral-500">
            Saved addresses speed up checkout. Your default address is pre-selected at
            checkout.
          </p>
        </div>
      </div>

      <AddressManager addresses={addresses} />
    </div>
  );
}
