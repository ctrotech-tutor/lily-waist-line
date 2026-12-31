import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AdminEmptyState, AdminPageHeader } from "@/features/admin/components/admin-kit";
import { ReviewModerationRow } from "@/features/admin/components/review-moderation-row";
import { requireAdminPage } from "@/features/admin/guards";
import { getAdminReviews } from "@/features/admin/queries-reviews";
import { ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin reviews" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

interface AdminReviewsPageProps {
  searchParams: Promise<{ page?: string }>;
}

/** Customer review moderation: newest first, publish or hide in one click. */
export default async function AdminReviewsPage({ searchParams }: AdminReviewsPageProps) {
  await requireAdminPage();
  const params = await searchParams;
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  const result = await getAdminReviews({ page, pageSize: PAGE_SIZE }).catch(() => ({
    reviews: [],
    total: 0,
    page,
    pageSize: PAGE_SIZE,
    totalPages: 1,
  }));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Moderation"
        title="Reviews"
        description={`${result.total} ${result.total === 1 ? "review" : "reviews"} from customers. Hide anything that should not be public; hidden reviews disappear from product pages and rating averages straight away.`}
      />

      {result.reviews.length === 0 ? (
        <AdminEmptyState
          icon={Star}
          title="No reviews yet"
          description="Reviews appear here after a customer writes their first one."
        />
      ) : (
        <Card className="overflow-hidden border-rose-800/80 shadow-card">
          <CardContent className="p-0">
            <ul className="divide-y divide-rose-100/70">
              {result.reviews.map((review) => (
                <ReviewModerationRow key={review.id} review={review} />
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {result.totalPages > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-between">
          <span className="rounded-full border border-rose-800 bg-neutral-100 px-3.5 py-1.5 text-sm font-semibold text-neutral-700 shadow-sm">
            Page {result.page} of {result.totalPages}
          </span>
          <div className="flex gap-2">
            {result.page > 1 ? (
              <Link
                href={`${ROUTES.ADMIN_REVIEWS}?page=${result.page - 1}`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <ChevronLeft className="size-4" aria-hidden /> Previous
              </Link>
            ) : (
              <span className={cn(buttonVariants({ variant: "outline", size: "sm" }), "pointer-events-none opacity-40")}>
                <ChevronLeft className="size-4" aria-hidden /> Previous
              </span>
            )}
            {result.page < result.totalPages ? (
              <Link
                href={`${ROUTES.ADMIN_REVIEWS}?page=${result.page + 1}`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Next <ChevronRight className="size-4" aria-hidden />
              </Link>
            ) : (
              <span className={cn(buttonVariants({ variant: "outline", size: "sm" }), "pointer-events-none opacity-40")}>
                Next <ChevronRight className="size-4" aria-hidden />
              </span>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
