import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { getPublishedPostBySlug } from "@/features/journal/queries";
import { ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface JournalPostPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: JournalPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPostBySlug(slug);
  if (!post) return { title: "Article not found" };
  return {
    title: post.title,
    description: post.excerpt,
    openGraph: post.coverImageUrl
      ? { title: post.title, description: post.excerpt, images: [post.coverImageUrl] }
      : undefined,
  };
}

function formatDate(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

/** One journal article: paragraphs split on blank lines, no markup needed. */
export default async function JournalPostPage({ params }: JournalPostPageProps) {
  const { slug } = await params;
  const post = await getPublishedPostBySlug(slug);
  if (!post) notFound();

  const paragraphs = post.body.split(/\n{2,}/).map((part) => part.trim()).filter(Boolean);

  return (
    <article className="mx-auto max-w-3xl space-y-10">
      <header className="space-y-4 text-center">
        <p className="flex items-center justify-center gap-3 text-[0.7rem] font-bold uppercase tracking-[0.22em] text-rose-700">
          <span aria-hidden className="h-px w-8 bg-gold" />
          Journal · {formatDate(post.publishedAt)}
          <span aria-hidden className="h-px w-8 bg-gold" />
        </p>
        <h1 className="font-serif text-4xl leading-[1.12] tracking-tight text-neutral-950 sm:text-5xl">
          {post.title}
        </h1>
        <p className="mx-auto max-w-2xl text-lg leading-relaxed text-neutral-500">
          {post.excerpt}
        </p>
      </header>

      {post.coverImageUrl && (
        <Image
          src={post.coverImageUrl}
          alt=""
          width={1200}
          height={675}
          priority
          sizes="(max-width: 768px) calc(100vw - 40px), 672px"
          className="aspect-[16/9] w-full rounded-[2rem] object-cover shadow-lift"
        />
      )}

      <div className="space-y-6">
        {paragraphs.map((paragraph, index) => (
          <p
            key={index}
            className={cn(
              "text-[1.05rem] leading-[1.9] text-neutral-800",
              index === 0 &&
                "first-letter:float-left first-letter:mr-3 first-letter:font-serif first-letter:text-6xl first-letter:font-semibold first-letter:leading-[0.85] first-letter:text-rose-800",
            )}
          >
            {paragraph}
          </p>
        ))}
      </div>

      <div className="brand-sheen flex flex-col items-start justify-between gap-5 rounded-[2rem] bg-rose-950 px-7 py-9 text-white shadow-lift sm:flex-row sm:items-center sm:px-9">
        <div>
          <h2 className="font-serif text-2xl tracking-tight">Ready when you are</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-rose-100/80">
            Measure once with the size guide, or let the fit finder pick for you.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2.5">
          <Link
            href={ROUTES.SHOP}
            className={cn(buttonVariants({ size: "lg" }), "bg-gold-soft text-neutral-950 hover:bg-gold-soft/85")}
          >
            Shop trainers <ArrowRight className="size-4" aria-hidden />
          </Link>
          <Link
            href={ROUTES.SIZE_GUIDE}
            className={cn(buttonVariants({ size: "lg", variant: "outline" }), "border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white")}
          >
            Size guide
          </Link>
        </div>
      </div>

      <p className="text-sm">
        <Link
          href={ROUTES.JOURNAL}
          className="inline-flex items-center gap-1.5 font-semibold text-rose-800 underline-offset-4 hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden /> Back to the journal
        </Link>
      </p>
    </article>
  );
}
