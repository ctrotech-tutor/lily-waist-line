import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";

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
    <article className="mx-auto max-w-3xl space-y-8">
      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-rose-700">
          Journal · {formatDate(post.publishedAt)}
        </p>
        <h1 className="font-serif text-3xl leading-tight tracking-tight text-neutral-950 sm:text-4xl">
          {post.title}
        </h1>
        <p className="text-base leading-relaxed text-neutral-500">{post.excerpt}</p>
      </header>

      {post.coverImageUrl && (
        <Image
          src={post.coverImageUrl}
          alt=""
          width={1200}
          height={675}
          priority
          className="aspect-[16/9] w-full rounded-3xl object-cover"
        />
      )}

      <div className="space-y-5">
        {paragraphs.map((paragraph, index) => (
          <p key={index} className="text-base leading-relaxed text-neutral-700">
            {paragraph}
          </p>
        ))}
      </div>

      <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-neutral-950 px-6 py-7 text-white sm:flex-row sm:items-center">
        <div>
          <h2 className="font-serif text-xl">Ready when you are</h2>
          <p className="mt-1 text-sm text-white/70">
            Measure once with the size guide, or let the fit finder pick for you.
          </p>
        </div>
        <div className="flex shrink-0 gap-2.5">
          <Link href={ROUTES.SHOP} className={cn(buttonVariants({ size: "lg" }), "bg-rose-700 hover:bg-rose-800")}>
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

      <p className="text-sm text-neutral-500">
        <Link href={ROUTES.JOURNAL} className="font-medium text-rose-700 underline-offset-4 hover:underline">
          Back to the journal
        </Link>
      </p>
    </article>
  );
}
