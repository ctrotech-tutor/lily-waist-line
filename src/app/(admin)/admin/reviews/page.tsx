import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
      <div>
        <h1 className="font-serif text-3xl text-neutral-950">Reviews</h1>
        <p className="mt-1 text-sm text-neutral-500">
          {result.total} {result.total === 1 ? "review" : "reviews"} from customers. Hide
          anything that should not be public; hidden reviews disappear from product pages and
          rating averages straight away.
        </p>
      </div>

      {result.reviews.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-14 text-center">
          <p className="font-medium text-neutral-900">No reviews yet</p>
          <p className="mt-1 text-sm text-neutral-500">
            Reviews appear here after a customer writes their first one.
          </p>
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <ul className="divide-y divide-neutral-100">
              {result.reviews.map((review) => (
                <ReviewModerationRow key={review.id} review={review} />
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {result.totalPages > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-between">
          <span className="text-sm text-neutral-500">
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
