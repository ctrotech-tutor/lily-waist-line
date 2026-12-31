"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  createBundleAction,
  deleteBundleAction,
  updateBundleAction,
} from "../actions-bundles";
import type { AdminBundleListItem } from "../queries-bundles";

interface ProductOption {
  id: string;
  name: string;
}

interface BundleAdminFormProps {
  /** Undefined in create mode. */
  bundle?: AdminBundleListItem;
  productOptions: ProductOption[];
  /** Create mode renders a compact card form; edit mode includes delete. */
  mode: "create" | "edit";
}

/** Create/edit form for one bundle, including product membership picks. */
export function BundleAdminForm({ bundle, productOptions, mode }: BundleAdminFormProps) {
  const router = useRouter();
  const [name, setName] = React.useState(bundle?.name ?? "");
  const [description, setDescription] = React.useState(bundle?.description ?? "");
  const [discountPercent, setDiscountPercent] = React.useState(String(bundle?.discountPercent ?? 10));
  const [sortOrder, setSortOrder] = React.useState(String(bundle?.sortOrder ?? 0));
  const [isActive, setIsActive] = React.useState(bundle?.isActive ?? true);
  const [selected, setSelected] = React.useState<Set<string>>(
    () => new Set(bundle?.productIds ?? []),
  );
  const [saving, setSaving] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  const toggle = (productId: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const percent = Number(discountPercent);
    const order = Number(sortOrder);
    if (!Number.isInteger(percent) || percent < 1 || percent > 90) {
      toast.error("Discount must be a whole number between 1 and 90.");
      return;
    }
    if (selected.size < 2) {
      toast.error("Pick at least two trainers for the set.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        discountPercent: percent,
        isActive,
        sortOrder: Number.isInteger(order) ? order : 0,
        productIds: [...selected],
      };
      const result =
        mode === "create"
          ? await createBundleAction(payload)
          : await updateBundleAction({ ...payload, bundleId: bundle!.id });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(mode === "create" ? "Bundle created." : "Bundle saved.");
      if (mode === "create") {
        setName("");
        setDescription("");
        setSelected(new Set());
      }
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setDeleting(true);
    try {
      const result = await deleteBundleAction({ bundleId: bundle!.id });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Bundle deleted.");
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${mode}-bundle-name`}>Bundle name</Label>
          <Input
            id={`${mode}-bundle-name`}
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            maxLength={120}
            placeholder="The Complete Sculpt Set"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor={`${mode}-bundle-discount`}>Discount %</Label>
            <Input
              id={`${mode}-bundle-discount`}
              type="number"
              min={1}
              max={90}
              step={1}
              value={discountPercent}
              onChange={(event) => setDiscountPercent(event.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${mode}-bundle-order`}>Sort order</Label>
            <Input
              id={`${mode}-bundle-order`}
              type="number"
              min={0}
              max={999}
              step={1}
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${mode}-bundle-description`}>Description (optional)</Label>
        <textarea
          id={`${mode}-bundle-description`}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={500}
          rows={2}
          placeholder="One or two sentences shown on the product page."
          className="w-full rounded-2xl border border-neutral-300 bg-neutral-100 px-4 py-3 text-sm leading-relaxed shadow-sm transition-all placeholder:text-neutral-500 hover:border-rose-300 focus-visible:border-rose-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-400/30"
        />
      </div>

      <div>
        <p className="text-sm font-semibold text-neutral-950">
          Trainers in this set <span className="font-normal text-neutral-500">({selected.size} picked, minimum 2)</span>
        </p>
        <div className="mt-2 max-h-44 space-y-1 overflow-y-auto rounded-2xl border border-rose-800 bg-blush/30 p-3">
          {productOptions.map((product) => (
            <label key={product.id} className="flex cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-100/80">
              <input
                type="checkbox"
                checked={selected.has(product.id)}
                onChange={() => toggle(product.id)}
                className="size-4 accent-rose-700"
              />
              {product.name}
            </label>
          ))}
          {productOptions.length === 0 && (
            <p className="px-2.5 py-2 text-sm leading-relaxed text-neutral-500">No live products yet. Publish a trainer first.</p>
          )}
        </div>
      </div>

      <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-neutral-800">
        <input
          type="checkbox"
          checked={isActive}
          onChange={(event) => setIsActive(event.target.checked)}
          className="size-4 accent-rose-700"
        />
        Active (visible as a set on product pages and discounted in carts)
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="animate-spin" aria-hidden />}
          {saving ? "Saving…" : mode === "create" ? "Create bundle" : "Save changes"}
        </Button>
        {mode === "edit" && (
          <Button
            type="button"
            variant={confirmDelete ? "destructive" : "outline"}
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? (
              <Loader2 className="animate-spin" aria-hidden />
            ) : (
              <Trash2 aria-hidden />
            )}
            {deleting ? "Deleting…" : confirmDelete ? "Click again to delete" : "Delete bundle"}
          </Button>
        )}
      </div>
    </form>
  );
}
