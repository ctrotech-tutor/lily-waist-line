"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MapPin, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

import { deleteAddressAction, setDefaultAddressAction } from "../actions-addresses";
import type { AddressSummary } from "../schemas";
import { AddressForm } from "./address-form";

interface AddressManagerProps {
  addresses: AddressSummary[];
}

function formatAddress(address: AddressSummary): string[] {
  const lines = [
    `${address.firstName} ${address.lastName}`,
    ...(address.company ? [address.company] : []),
    address.addressLine1,
    ...(address.addressLine2 ? [address.addressLine2] : []),
    `${address.city}, ${address.state} ${address.postalCode}`,
    address.country,
    ...(address.phone ? [address.phone] : []),
  ];
  return lines;
}

/**
 * Address book list + inline create/edit. Mutations call server actions,
 * toast the result, and refresh the server-rendered list.
 */
export function AddressManager({ addresses }: AddressManagerProps) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const runAction = async (
    id: string,
    action: () => Promise<{ success: boolean; error?: string }>,
    successMessage: string,
  ) => {
    setPendingId(id);
    try {
      const result = await action();
      if (!result.success) {
        toast.error(result.error ?? "Something went wrong. Please try again.");
        return;
      }
      toast.success(successMessage);
      setConfirmDeleteId(null);
      setEditingId(null);
      router.refresh();
    } finally {
      setPendingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-neutral-600">
          {addresses.length === 0
            ? "No saved addresses yet."
            : `${addresses.length} saved ${addresses.length === 1 ? "address" : "addresses"}`}
        </p>
        {!creating && (
          <Button type="button" onClick={() => { setCreating(true); setEditingId(null); }}>
            <Plus aria-hidden /> Add new address
          </Button>
        )}
      </div>

      {creating && (
        <Card className="border-rose-800 shadow-soft">
          <CardContent className="p-6 sm:p-7">
            <AddressForm onDone={() => setCreating(false)} onCancel={() => setCreating(false)} />
          </CardContent>
        </Card>
      )}

      {addresses.length === 0 && !creating ? (
        <Card className="brand-sheen border-dashed border-rose-700 bg-gradient-to-br from-neutral-100 to-blush/50 shadow-card">
          <CardContent className="flex flex-col items-center gap-4 px-6 py-12 text-center">
            <span className="flex size-16 items-center justify-center rounded-full bg-rose-900 text-rose-300">
              <MapPin className="size-7" aria-hidden />
            </span>
            <div className="space-y-1.5">
              <p className="font-serif text-2xl tracking-tight text-neutral-950">No addresses saved</p>
              <p className="text-sm leading-relaxed text-neutral-500">
                Add a shipping address to check out faster next time.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {addresses.map((address) => {
            const isEditing = editingId === address.id;
            const pending = pendingId === address.id;

            if (isEditing) {
              return (
                <Card key={address.id} className="border-rose-800 shadow-soft md:col-span-2">
                  <CardContent className="p-6 sm:p-7">
                    <AddressForm
                      initial={address}
                      onDone={() => setEditingId(null)}
                      onCancel={() => setEditingId(null)}
                    />
                  </CardContent>
                </Card>
              );
            }

            return (
              <Card key={address.id} className={cn("shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift", address.isDefault && "brand-sheen border-rose-300 bg-gradient-to-br from-neutral-100 to-rose-900/80 shadow-soft ring-1 ring-rose-200")}>
                <CardContent className="flex h-full flex-col gap-4 pt-6">
                  <div className="flex flex-wrap items-center gap-2">
                    {address.label && (
                      <span className="rounded-full border border-neutral-200 bg-cream px-3 py-1 text-xs font-semibold text-neutral-800">
                        {address.label}
                      </span>
                    )}
                    {address.isDefault && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-800 px-3 py-1 text-xs font-semibold text-white shadow-sm">
                        <Star className="size-3 fill-current" aria-hidden /> Default
                      </span>
                    )}
                    {address.isBilling && (
                      <span className="rounded-full border border-gold-soft bg-gold-soft/50 px-3 py-1 text-xs font-semibold text-neutral-900">
                        Billing
                      </span>
                    )}
                  </div>

                  <address className="flex-1 text-sm not-italic leading-relaxed text-neutral-700">
                    {formatAddress(address).map((line, index) => (
                      <span key={`${address.id}-${index}`} className={cn("block", index === 0 && "font-serif text-lg font-semibold tracking-tight text-neutral-950")}>
                        {line}
                      </span>
                    ))}
                  </address>

                  <div className="flex flex-wrap items-center gap-1.5 border-t border-rose-800/80 pt-3.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={pending}
                      onClick={() => { setEditingId(address.id); setCreating(false); }}
                    >
                      <Pencil aria-hidden /> Edit
                    </Button>

                    {!address.isDefault && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={pending}
                        onClick={() =>
                          runAction(address.id, () => setDefaultAddressAction({ id: address.id }), "Default address updated.")
                        }
                      >
                        {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Star aria-hidden />}
                        Set as default
                      </Button>
                    )}

                    <span className="flex-1" />

                    {confirmDeleteId === address.id ? (
                      <>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={pending}
                          onClick={() =>
                            runAction(address.id, () => deleteAddressAction({ id: address.id }), "Address deleted.")
                          }
                        >
                          {pending && <Loader2 className="animate-spin" aria-hidden />}
                          Confirm delete
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={pending}
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </Button>
                      </>
                    ) : (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={pending}
                        onClick={() => setConfirmDeleteId(address.id)}
                        className="text-rose-400 hover:bg-rose-900 hover:text-rose-300"
                      >
                        <Trash2 aria-hidden /> Delete
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
