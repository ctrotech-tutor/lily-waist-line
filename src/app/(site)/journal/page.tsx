import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";

import { getPublishedPosts } from "@/features/journal/queries";
import { ROUTE_BUILDERS, ROUTES } from "@/lib/config/routes";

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
  const [featured, ...rest] = posts;

  return (
    <div className="space-y-12">
      <section className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
        <div className="space-y-4">
          <p className="flex items-center gap-3 text-[0.7rem] font-bold uppercase tracking-[0.22em] text-rose-700">
            <span aria-hidden className="h-px w-8 bg-gold" />
            Journal
          </p>
          <h1 className="font-serif text-4xl leading-[1.08] tracking-tight text-neutral-950 sm:text-5xl">
            Notes on fit, fabric, and <em className="italic text-rose-800">how we work</em>
          </h1>
          <p className="max-w-lg leading-relaxed text-neutral-600">
            Short, honest guides from the team: how to measure, how compression levels really
            feel, and exactly what happens after you place an order.
          </p>
        </div>
        <div className="overflow-hidden rounded-[2rem] shadow-lift">
          <Image
            src="/images/brand/journal-hero.jpg"
            alt="A blush pink waist trainer beside a blank journal, tea, and dried roses"
            width={1400}
            height={1050}
            priority
            sizes="(max-width: 1024px) calc(100vw - 40px), 50vw"
            className="aspect-[4/3] w-full object-cover lg:aspect-[16/11]"
          />
        </div>
      </section>

      {posts.length === 0 ? (
        <div className="brand-sheen flex flex-col items-center gap-5 rounded-[2rem] border border-rose-100 bg-gradient-to-br from-white to-blush/50 px-6 py-16 text-center shadow-soft">
          <span className="flex size-16 items-center justify-center rounded-full bg-rose-100 text-rose-800">
            <BookOpen className="size-7" aria-hidden />
          </span>
          <div className="space-y-2">
            <h2 className="font-serif text-3xl tracking-tight text-neutral-950">
              First entries are coming
            </h2>
            <p className="mx-auto max-w-sm text-sm leading-relaxed text-neutral-500">
              The journal is being written right now. Meanwhile, the size guide covers the fit
              basics in two minutes.
            </p>
          </div>
          <Link
            href={ROUTES.SIZE_GUIDE}
            className="text-sm font-bold text-rose-800 underline-offset-4 hover:underline"
          >
            Read the size guide
          </Link>
        </div>
      ) : (
        <>
          {featured && (
            <Link
              href={ROUTE_BUILDERS.journalPost(featured.slug)}
              className="group grid overflow-hidden rounded-[2rem] border border-neutral-200/80 bg-white shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift lg:grid-cols-2"
            >
              {featured.coverImageUrl ? (
                <span className="block overflow-hidden">
                  <Image
                    src={featured.coverImageUrl}
                    alt=""
                    width={1200}
                    height={800}
                    sizes="(max-width: 1024px) calc(100vw - 40px), 50vw"
                    className="aspect-[16/10] h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 lg:aspect-auto"
                  />
                </span>
              ) : (
                <span className="brand-sheen flex aspect-[16/10] items-center justify-center bg-blush text-rose-800 lg:aspect-auto lg:min-h-72">
                  <BookOpen className="size-12" aria-hidden />
                </span>
              )}
              <span className="flex flex-col justify-center px-7 py-8 sm:px-10">
                <span className="text-[0.7rem] font-bold uppercase tracking-[0.2em] text-rose-700">
                  Latest · {formatDate(featured.publishedAt)}
                </span>
                <span className="mt-3 font-serif text-3xl leading-tight tracking-tight text-neutral-950 transition-colors group-hover:text-rose-900">
                  {featured.title}
                </span>
                <span className="mt-3 line-clamp-3 leading-relaxed text-neutral-600">
                  {featured.excerpt}
                </span>
                <span className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-rose-800">
                  Read the entry
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                </span>
              </span>
            </Link>
          )}

          {rest.length > 0 && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((post) => (
                <Link
                  key={post.id}
                  href={ROUTE_BUILDERS.journalPost(post.slug)}
                  className="group flex flex-col overflow-hidden rounded-[1.5rem] border border-neutral-200/80 bg-white shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift"
                >
                  {post.coverImageUrl ? (
                    <span className="block overflow-hidden">
                      <Image
                        src={post.coverImageUrl}
                        alt=""
                        width={640}
                        height={360}
                        sizes="(max-width: 640px) calc(100vw - 40px), (max-width: 1024px) calc(50vw - 25px), 33vw"
                        className="aspect-[16/9] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </span>
                  ) : (
                    <span className="brand-sheen flex aspect-[16/9] w-full items-center justify-center bg-blush text-rose-800">
                      <BookOpen className="size-9" aria-hidden />
                    </span>
                  )}
                  <span className="flex flex-1 flex-col px-6 py-5">
                    <span className="text-[0.7rem] font-bold uppercase tracking-[0.18em] text-rose-700">
                      {formatDate(post.publishedAt)}
                    </span>
                    <span className="mt-2 font-serif text-xl leading-snug tracking-tight text-neutral-950 transition-colors group-hover:text-rose-900">
                      {post.title}
                    </span>
                    <span className="mt-2 line-clamp-3 text-sm leading-relaxed text-neutral-600">
                      {post.excerpt}
                    </span>
                    <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-bold text-rose-800">
                      Read
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
