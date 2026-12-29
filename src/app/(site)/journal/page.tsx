import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";

import { getPublishedPosts } from "@/features/journal/queries";
import { ROUTE_BUILDERS } from "@/lib/config/routes";

export const metadata: Metadata = {
  title: "Journal",
  description:
    "Fit guides, compression explainers, and honest notes on how shopping and manual payments work at Lily Waist Line.",
};

export const dynamic = "force-dynamic";

function formatDate(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

/** Journal index: fit education and store transparency, newest first. */
export default async function JournalPage() {
  const posts = await getPublishedPosts();

  return (
    <div className="space-y-10">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-rose-700">Journal</p>
        <h1 className="font-serif text-3xl tracking-tight text-neutral-950 sm:text-4xl">
          Notes on fit, fabric, and how we work
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-neutral-500">
          Short, honest guides from the team: how to measure, how compression levels really feel,
          and exactly what happens after you place an order.
        </p>
      </div>

      {posts.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-16 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-neutral-100 text-neutral-400">
            <BookOpen className="size-7" aria-hidden />
          </span>
          <div className="space-y-1.5">
            <h2 className="font-serif text-2xl text-neutral-950">First entries are coming</h2>
            <p className="mx-auto max-w-sm text-sm text-neutral-500">
              The journal is being written right now. Meanwhile, the size guide covers the fit
              basics in two minutes.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <Link
              key={post.id}
              href={ROUTE_BUILDERS.journalPost(post.slug)}
              className="group flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white transition-shadow hover:shadow-lg"
            >
              {post.coverImageUrl ? (
                <Image
                  src={post.coverImageUrl}
                  alt=""
                  width={640}
                  height={360}
                  className="aspect-[16/9] w-full object-cover"
                />
              ) : (
                <span className="flex aspect-[16/9] w-full items-center justify-center bg-rose-50 text-rose-700">
                  <BookOpen className="size-8" aria-hidden />
                </span>
              )}
              <span className="flex flex-1 flex-col px-5 py-4">
                <span className="text-xs font-medium text-neutral-400">
                  {formatDate(post.publishedAt)}
                </span>
                <span className="mt-1.5 font-serif text-lg leading-snug text-neutral-950 group-hover:text-rose-800">
                  {post.title}
                </span>
                <span className="mt-2 line-clamp-3 text-sm leading-relaxed text-neutral-600">
                  {post.excerpt}
                </span>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-neutral-950">
                  Read
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
