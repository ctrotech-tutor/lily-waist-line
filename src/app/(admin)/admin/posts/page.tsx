import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";

import { PostAdminForm } from "@/features/admin/components/post-admin-form";
import { requireAdminPage } from "@/features/admin/guards";
import { getAdminPosts } from "@/features/admin/queries-posts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AdminEmptyState, AdminPageHeader } from "@/features/admin/components/admin-kit";
import { ROUTE_BUILDERS } from "@/lib/config/routes";

export const metadata: Metadata = { title: "Admin journal" };
export const dynamic = "force-dynamic";

/** Journal management: drafts, publishing, and edits for /journal. */
export default async function AdminPostsPage() {
  await requireAdminPage();
  const posts = await getAdminPosts().catch(() => []);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Content"
        title="Journal"
        description="Write fit guides and honest store notes. Published posts appear on /journal and in the sitemap for search engines. Plain paragraphs only: a blank line starts a new one."
      />

      <Card className="border-rose-100/80 shadow-soft">
        <CardHeader>
          <CardTitle className="flex items-center gap-3 tracking-tight">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-800">
              <BookOpen className="size-4.5" aria-hidden />
            </span>
            New post
          </CardTitle>
        </CardHeader>
        <CardContent>
          <PostAdminForm mode="create" />
        </CardContent>
      </Card>

      {posts.length === 0 ? (
        <AdminEmptyState
          icon={BookOpen}
          title="No posts yet"
          description="Your first article takes two minutes. Start with sizing help your customers ask about most."
        />
      ) : (
        posts.map((post) => (
          <Card key={post.id} className="border-rose-100/80 shadow-card">
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center gap-2.5">
                {post.title}
                <span
                  className={
                    post.status === "PUBLISHED"
                      ? "rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold text-emerald-950 ring-1 ring-emerald-300/70"
                      : "rounded-full bg-cream px-3 py-0.5 text-xs font-bold text-neutral-700 ring-1 ring-neutral-300/80"
                  }
                >
                  {post.status === "PUBLISHED" ? "Published" : "Draft"}
                </span>
                {post.status === "PUBLISHED" && (
                  <Link
                    href={ROUTE_BUILDERS.journalPost(post.slug)}
                    className="text-sm font-semibold text-rose-800 underline-offset-4 hover:underline"
                  >
                    View live
                  </Link>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <PostAdminForm mode="edit" post={post} />
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
