"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { createPostAction, deletePostAction, updatePostAction } from "../actions-posts";
import type { AdminPostListItem } from "../queries-posts";

interface PostAdminFormProps {
  post?: AdminPostListItem;
  mode: "create" | "edit";
}

type Status = "DRAFT" | "PUBLISHED";

/** Create/edit form for one journal post. Blank line in the body = new paragraph. */
export function PostAdminForm({ post, mode }: PostAdminFormProps) {
  const router = useRouter();
  const [title, setTitle] = React.useState(post?.title ?? "");
  const [excerpt, setExcerpt] = React.useState(post?.excerpt ?? "");
  const [body, setBody] = React.useState(post?.body ?? "");
  const [coverImageUrl, setCoverImageUrl] = React.useState(post?.coverImageUrl ?? "");
  const [status, setStatus] = React.useState<Status>(
    post?.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
  );
  const [saving, setSaving] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        excerpt: excerpt.trim(),
        body: body.trim(),
        coverImageUrl: coverImageUrl.trim() || null,
        status,
      };
      const result =
        mode === "create"
          ? await createPostAction(payload)
          : await updatePostAction({ ...payload, postId: post!.id });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(
        status === "PUBLISHED" ? "Published to the journal." : "Saved as draft.",
      );
      if (mode === "create") {
        setTitle("");
        setExcerpt("");
        setBody("");
        setCoverImageUrl("");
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
      const result = await deletePostAction({ postId: post!.id });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Post deleted.");
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  const prefix = mode === "create" ? "new-post" : `post-${post!.id}`;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor={`${prefix}-title`}>Title</Label>
        <Input
          id={`${prefix}-title`}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          required
          maxLength={160}
          placeholder="How to measure your waist for a trainer that actually fits"
        />
        {mode === "edit" && (
          <p className="text-xs font-medium leading-relaxed text-neutral-500">
            URL: /journal/{post!.slug} (set from the title at creation)
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${prefix}-excerpt`}>Excerpt</Label>
        <textarea
          id={`${prefix}-excerpt`}
          value={excerpt}
          onChange={(event) => setExcerpt(event.target.value)}
          required
          maxLength={320}
          rows={2}
          placeholder="One or two sentences shown on the journal index and in search results."
          className="w-full rounded-2xl border border-neutral-300 bg-neutral-100 px-4 py-3 text-sm leading-relaxed shadow-sm transition-all placeholder:text-neutral-500 hover:border-rose-300 focus-visible:border-rose-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-600/20"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${prefix}-body`}>Body</Label>
        <textarea
          id={`${prefix}-body`}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          required
          maxLength={20000}
          rows={10}
          placeholder={"Write in plain paragraphs. Leave a blank line between paragraphs."}
          className="w-full rounded-2xl border border-neutral-300 bg-neutral-100 px-4 py-3 text-sm leading-relaxed shadow-sm transition-all placeholder:text-neutral-500 hover:border-rose-300 focus-visible:border-rose-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-600/20"
        />
        <p className="text-xs font-medium leading-relaxed text-neutral-500">{body.trim() ? body.trim().split(/\n{2,}/).filter(Boolean).length : 0} paragraphs · {body.length}/20000 characters</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${prefix}-cover`}>Cover image URL (optional)</Label>
          <Input
            id={`${prefix}-cover`}
            value={coverImageUrl}
            onChange={(event) => setCoverImageUrl(event.target.value)}
            placeholder="https://… (public image URL)"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${prefix}-status`}>Status</Label>
          <select
            id={`${prefix}-status`}
            value={status}
            onChange={(event) => setStatus(event.target.value as Status)}
            className="h-11 w-full rounded-2xl border border-neutral-300 bg-neutral-100 px-3.5 text-sm font-medium shadow-sm transition-all hover:border-rose-300 focus-visible:border-rose-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-600/20"
          >
            <option value="DRAFT">Draft (only visible here)</option>
            <option value="PUBLISHED">Published (live on /journal)</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="animate-spin" aria-hidden />}
          {saving ? "Saving…" : mode === "create" ? "Create post" : "Save changes"}
        </Button>
        {mode === "edit" && (
          <Button
            type="button"
            variant={confirmDelete ? "destructive" : "outline"}
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? <Loader2 className="animate-spin" aria-hidden /> : <Trash2 aria-hidden />}
            {deleting ? "Deleting…" : confirmDelete ? "Click again to delete" : "Delete post"}
          </Button>
        )}
      </div>
    </form>
  );
}
