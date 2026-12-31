"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { EyeOff, Loader2, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { deletePhotoAction, setPhotoPublishedAction } from "../actions-photos";
import type { AdminPhotoListItem } from "../queries-photos";

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/** One customer photo in the admin moderation list. */
export function PhotoModerationRow({ photo }: { photo: AdminPhotoListItem }) {
  const router = useRouter();
  const [published, setPublished] = React.useState(photo.isPublished);
  const [pending, setPending] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [deleted, setDeleted] = React.useState(false);

  const toggle = async () => {
    const next = !published;
    setPending(true);
    try {
      const result = await setPhotoPublishedAction({ photoId: photo.id, isPublished: next });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      setPublished(next);
      toast.success(next ? "Photo is now on the customer wall." : "Photo hidden from the wall.");
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setPending(true);
    try {
      const result = await deletePhotoAction({ photoId: photo.id });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      setDeleted(true);
      toast.success("Photo deleted.");
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  };

  if (deleted) return null;

  return (
    <li className="flex gap-4 px-5 py-4 transition-colors hover:bg-rose-900/50">
      <Image
        src={photo.imageUrl}
        alt={photo.caption ?? photo.productName}
        width={72}
        height={90}
        className="aspect-[4/5] w-[72px] shrink-0 rounded-xl bg-blush object-cover ring-1 ring-rose-100"
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={
              published
                ? "rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold text-emerald-950 ring-1 ring-emerald-300/70"
                : "rounded-full bg-amber-100 px-3 py-0.5 text-xs font-bold text-amber-950 ring-1 ring-amber-300/70"
            }
          >
            {published ? "Live" : "Needs review"}
          </span>
          <span className="text-xs text-neutral-500">{formatDate(photo.createdAt)}</span>
        </div>
        {photo.caption && <p className="mt-1.5 text-sm font-medium leading-relaxed text-neutral-800">{photo.caption}</p>}
        <p className="mt-1 text-xs text-neutral-500">
          {photo.authorName}
          {photo.customerEmail ? ` (${photo.customerEmail})` : ""} · {photo.productName}
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <Button type="button" variant={published ? "outline" : "default"} size="sm" onClick={toggle} disabled={pending}>
            {pending ? (
              <Loader2 className="animate-spin" aria-hidden />
            ) : published ? (
              <EyeOff aria-hidden />
            ) : (
              <RotateCcw aria-hidden />
            )}
            {published ? "Hide photo" : "Publish photo"}
          </Button>
          <Button
            type="button"
            variant={confirmDelete ? "destructive" : "outline"}
            size="sm"
            onClick={handleDelete}
            disabled={pending}
          >
            <Trash2 aria-hidden />
            {confirmDelete ? "Click again to delete" : "Delete"}
          </Button>
        </div>
      </div>
    </li>
  );
}
