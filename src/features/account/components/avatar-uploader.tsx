"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { deleteAvatarAction, updateAvatarAction } from "../actions-avatar";

const MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"];

interface AvatarUploaderProps {
  fullName: string;
  avatarUrl: string | null;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function AvatarUploader({ fullName, avatarUrl }: AvatarUploaderProps) {
  const router = useRouter();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [pending, setPending] = React.useState<"upload" | "delete" | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!ALLOWED.includes(file.type)) {
      toast.error("Please choose a JPEG, PNG, WebP, or GIF image.");
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error("Image must be 2 MB or smaller.");
      return;
    }

    setPending("upload");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const result = await updateAvatarAction(formData);
      if (!result.success) {
        toast.error(result.error ?? "Upload failed. Please try again.");
      } else {
        toast.success("Avatar updated.");
        router.refresh();
      }
    } finally {
      setPending(null);
    }
  };

  const handleDelete = async () => {
    setPending("delete");
    try {
      const result = await deleteAvatarAction();
      if (!result.success) {
        toast.error(result.error ?? "Couldn't remove avatar. Please try again.");
      } else {
        toast.success("Avatar removed.");
        setConfirmDelete(false);
        router.refresh();
      }
    } finally {
      setPending(null);
    }
  };

  return (
    <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
      <div className="relative size-24 shrink-0 overflow-hidden rounded-full bg-blush shadow-card ring-2 ring-gold-soft/80">
        {avatarUrl ? (
          <Image
            src={avatarUrl}
            alt={`${fullName}'s avatar`}
            fill
            sizes="80px"
            className="object-cover"
          />
        ) : (
          <span className="flex size-full items-center justify-center font-serif text-3xl font-semibold text-rose-200">
            {initials(fullName) || "?"}
          </span>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pending !== null}
            onClick={() => inputRef.current?.click()}
          >
            {pending === "upload" ? (
              <Loader2 className="animate-spin" aria-hidden />
            ) : (
              <Camera aria-hidden />
            )}
            Change photo
          </Button>

          {avatarUrl &&
            (confirmDelete ? (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={pending !== null}
                  onClick={handleDelete}
                >
                  {pending === "delete" && <Loader2 className="animate-spin" aria-hidden />}
                  Confirm remove
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={pending !== null}
                  onClick={() => setConfirmDelete(false)}
                >
                  Cancel
                </Button>
              </>
            ) : (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={pending !== null}
                onClick={() => setConfirmDelete(true)}
                className="text-rose-400 hover:bg-rose-900 hover:text-rose-300"
              >
                <Trash2 aria-hidden />
                Remove
              </Button>
            ))}
        </div>
        <p className="text-xs leading-relaxed text-neutral-500">JPEG, PNG, WebP, or GIF, up to 2 MB.</p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        aria-label="Upload a new avatar"
        onChange={handleFile}
      />
    </div>
  );
}
