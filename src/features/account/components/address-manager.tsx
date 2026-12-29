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
        <p className="text-sm text-neutral-500">
          {addresses.length === 0
            ? "No saved addresses yet."
            : `${addresses.length} saved ${addresses.length === 1 ? "address" : "addresses"}`}
        </p>
        {!creating && (
          <Button type="button" size="sm" onClick={() => { setCreating(true); setEditingId(null); }}>
            <Plus aria-hidden /> Add new address
          </Button>
        )}
      </div>

      {creating && (
        <Card>
          <CardContent className="pt-6">
            <AddressForm onDone={() => setCreating(false)} onCancel={() => setCreating(false)} />
          </CardContent>
        </Card>
      )}

      {addresses.length === 0 && !creating ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <MapPin className="size-10 text-neutral-300" aria-hidden />
            <div>
              <p className="font-medium text-neutral-900">No addresses saved</p>
              <p className="text-sm text-neutral-500">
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
                <Card key={address.id} className="md:col-span-2">
                  <CardContent className="pt-6">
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
              <Card key={address.id} className={cn(address.isDefault && "border-rose-300 ring-1 ring-rose-200")}>
                <CardContent className="flex h-full flex-col gap-4 pt-6">
                  <div className="flex flex-wrap items-center gap-2">
                    {address.label && (
                      <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-medium text-neutral-700">
                        {address.label}
                      </span>
                    )}
                    {address.isDefault && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-700 px-2.5 py-0.5 text-xs font-medium text-white">
                        <Star className="size-3 fill-current" aria-hidden /> Default
                      </span>
                    )}
                    {address.isBilling && (
                      <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-medium text-sky-900">
                        Billing
                      </span>
                    )}
                  </div>

                  <address className="flex-1 text-sm not-italic leading-relaxed text-neutral-700">
                    {formatAddress(address).map((line, index) => (
                      <span key={`${address.id}-${index}`} className={cn("block", index === 0 && "font-semibold text-neutral-950")}>
                        {line}
                      </span>
                    ))}
                  </address>

                  <div className="flex flex-wrap items-center gap-1.5 border-t border-neutral-100 pt-3">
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
                        className="text-rose-700 hover:bg-rose-50 hover:text-rose-800"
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
