import type { Metadata } from "next";
import Link from "next/link";

import { PostAdminForm } from "@/features/admin/components/post-admin-form";
import { requireAdminPage } from "@/features/admin/guards";
import { getAdminPosts } from "@/features/admin/queries-posts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ROUTE_BUILDERS } from "@/lib/config/routes";

export const metadata: Metadata = { title: "Admin journal" };
export const dynamic = "force-dynamic";

/** Journal management: drafts, publishing, and edits for /journal. */
export default async function AdminPostsPage() {
  await requireAdminPage();
  const posts = await getAdminPosts().catch(() => []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl text-neutral-950">Journal</h1>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-neutral-500">
          Write fit guides and honest store notes. Published posts appear on /journal and in the
          sitemap for search engines. Plain paragraphs only: a blank line starts a new one.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>New post</CardTitle>
        </CardHeader>
        <CardContent>
          <PostAdminForm mode="create" />
        </CardContent>
      </Card>

      {posts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-12 text-center">
          <p className="font-medium text-neutral-900">No posts yet</p>
          <p className="mt-1 text-sm text-neutral-500">
            Your first article takes two minutes. Start with sizing help your customers ask about
            most.
          </p>
        </div>
      ) : (
        posts.map((post) => (
          <Card key={post.id}>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center gap-2.5">
                {post.title}
                <span
                  className={
                    post.status === "PUBLISHED"
                      ? "rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-900"
                      : "rounded-full bg-neutral-200 px-2.5 py-0.5 text-xs font-semibold text-neutral-600"
                  }
                >
                  {post.status === "PUBLISHED" ? "Published" : "Draft"}
                </span>
                {post.status === "PUBLISHED" && (
                  <Link
                    href={ROUTE_BUILDERS.journalPost(post.slug)}
                    className="text-sm font-medium text-rose-700 underline-offset-4 hover:underline"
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
