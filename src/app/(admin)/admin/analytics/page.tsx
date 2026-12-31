import type { Metadata } from "next";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  BellRing,
  Clock3,
  CreditCard,
  DollarSign,
  Eye,
  ImageIcon,
  Package,
  BookOpen,
  Camera,
  Gift,
  Layers,
  Percent,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Star,
  TrendingUp,
  Users,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AdminPageHeader } from "@/features/admin/components/admin-kit";
import {
  EMPTY_ANALYTICS,
  getAdminAnalytics,
} from "@/features/admin/queries-analytics";
import { requireAdminPage } from "@/features/admin/guards";
import {
  EMPTY_OBSERVABILITY,
  getObservabilityOverview,
} from "@/features/observability/queries";
import { formatPrice } from "@/features/catalog/pricing";
import { ROUTE_BUILDERS, ROUTES } from "@/lib/config/routes";

export const metadata: Metadata = { title: "Admin analytics" };
export const dynamic = "force-dynamic";

interface Stat {
  label: string;
  value: string;
  hint?: string;
  icon: typeof DollarSign;
}

function StatCard({ stat }: { stat: Stat }) {
  return (
    <Card className="border-rose-800/80 shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift">
      <CardContent className="flex items-start gap-3.5 px-5 py-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-rose-900 text-rose-300 ring-1 ring-rose-200/70">
          <stat.icon className="size-5" aria-hidden />
        </span>
        <span className="min-w-0">
          <span className="block text-[0.68rem] font-bold uppercase tracking-[0.14em] text-neutral-500">
            {stat.label}
          </span>
          <span className="mt-0.5 block truncate font-serif text-2xl font-semibold tracking-tight text-neutral-950">
            {stat.value}
          </span>
          {stat.hint && <span className="mt-0.5 block text-xs leading-relaxed text-neutral-500">{stat.hint}</span>}
        </span>
      </CardContent>
    </Card>
  );
}

/** Funnel and operations snapshot: sales, payments, carts, stock, reviews. */
export default async function AdminAnalyticsPage() {
  await requireAdminPage();
  const [analytics, observability] = await Promise.all([
    getAdminAnalytics().catch(() => EMPTY_ANALYTICS),
    getObservabilityOverview().catch(() => EMPTY_OBSERVABILITY),
  ]);

  const funnel = observability.eventCounts30d;
  const pct = (numerator: number, denominator: number) =>
    denominator > 0 ? `${Math.round((numerator / denominator) * 1000) / 10}%` : "0%";
  const observabilityStats: Stat[] = [
    {
      label: "Storefront sessions (30d)",
      value: observability.sessions30d.toLocaleString(),
      hint: `${observability.totalEvents30d.toLocaleString()} first-party events`,
      icon: Activity,
    },
    {
      label: "Product views (30d)",
      value: funnel.product_view.toLocaleString(),
      hint: `${pct(funnel.add_to_cart, funnel.product_view)} reached add to cart`,
      icon: Eye,
    },
    {
      label: "Fit Finder completions",
      value: funnel.fit_finder_completed.toLocaleString(),
      hint: `${pct(funnel.fit_result_view, funnel.fit_finder_completed)} viewed a result`,
      icon: Sparkles,
    },
    {
      label: "Add to cart events",
      value: funnel.add_to_cart.toLocaleString(),
      hint: `${funnel.bundle_set_added.toLocaleString()} bundle adds`,
      icon: ShoppingCart,
    },
    {
      label: "Checkout starts",
      value: funnel.checkout_started.toLocaleString(),
      hint: `${pct(funnel.checkout_view, funnel.checkout_started)} reached checkout`,
      icon: CreditCard,
    },
    {
      label: "Orders placed events",
      value: funnel.order_placed.toLocaleString(),
      hint: `${pct(funnel.payment_proof_uploaded, funnel.order_placed)} uploaded proof`,
      icon: ShoppingBag,
    },
    {
      label: "Failed automations (7d)",
      value: String(observability.failedRuns7d),
      hint: "Daily sweeps and email jobs",
      icon: AlertTriangle,
    },
    {
      label: "Failed emails (30d)",
      value: String(observability.emailFailed30d),
      hint: `${observability.emailSent30d.toLocaleString()} sent, ${observability.emailSkipped30d.toLocaleString()} skipped`,
      icon: AlertTriangle,
    },
  ];

  const formatDateTime = (value: string) =>
    value
      ? new Date(value).toLocaleString("en-US", {
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
        })
      : "Unknown";
  const formatCounts = (counts: Record<string, string | number | boolean | null>) => {
    const entries = Object.entries(counts);
    return entries.length > 0
      ? entries.map(([key, value]) => `${key.replaceAll("_", " ")}: ${String(value ?? 0)}`).join(" · ")
      : "No counts recorded";
  };

  const stats: Stat[] = [
    {
      label: "Revenue (paid)",
      value: formatPrice(analytics.revenue),
      hint: `${analytics.ordersPaid} paid orders`,
      icon: DollarSign,
    },
    {
      label: "Payment completion",
      value: `${analytics.paymentCompletionPct}%`,
      hint: `${analytics.ordersPaid} of ${analytics.ordersTotal} orders paid`,
      icon: Percent,
    },
    {
      label: "Average order value",
      value: formatPrice(analytics.averageOrderValue),
      hint: "Paid orders only",
      icon: TrendingUp,
    },
    {
      label: "Orders (30 days)",
      value: String(analytics.ordersLast30Days),
      hint: `${analytics.ordersTotal} all time`,
      icon: ShoppingBag,
    },
    {
      label: "Units sold (paid)",
      value: String(analytics.unitsSold),
      icon: Package,
    },
    {
      label: "Customers",
      value: String(analytics.customersTotal),
      hint: `+${analytics.customersLast30Days} in 30 days`,
      icon: Users,
    },
    {
      label: "Proofs to review",
      value: String(analytics.pendingProofs),
      hint: "Waiting for verification",
      icon: ImageIcon,
    },
    {
      label: "Awaiting payment",
      value: String(analytics.awaitingPayment),
      hint: "Inside the 24h window",
      icon: Clock3,
    },
    {
      label: "Abandoned carts",
      value: String(analytics.abandonedCarts),
      hint: "Untouched for 24h+",
      icon: ShoppingCart,
    },
    {
      label: "Low stock variants",
      value: String(analytics.lowStockVariants),
      icon: AlertTriangle,
    },
    {
      label: "Back-in-stock signups",
      value: String(analytics.backInStockSignupsPending),
      hint: "Waiting for restock",
      icon: BellRing,
    },
    {
      label: "Reviews",
      value: String(analytics.reviewsTotal),
      hint:
        analytics.reviewsAverage !== null
          ? `${analytics.reviewsAverage} average rating`
          : "No published reviews yet",
      icon: Star,
    },
  ];

  const tier3Stats: Stat[] = [
    {
      label: "Active bundles",
      value: String(analytics.bundlesActive),
      hint: `${analytics.bundleOrders} paid bundle orders`,
      icon: Layers,
    },
    {
      label: "Bundle savings given",
      value: formatPrice(analytics.bundleDiscountTotal),
      hint: "Discounts on paid orders",
      icon: Percent,
    },
    {
      label: "Points earned",
      value: analytics.loyaltyPointsEarned.toLocaleString(),
      hint: "Base order earnings only",
      icon: Sparkles,
    },
    {
      label: "Points redeemed",
      value: analytics.loyaltyPointsRedeemed.toLocaleString(),
      hint: `${formatPrice(analytics.loyaltyPointsRedeemed / 100)} merchandise value used`,
      icon: Gift,
    },
    {
      label: "Points outstanding",
      value: analytics.loyaltyOutstandingPoints.toLocaleString(),
      hint: `${formatPrice(analytics.loyaltyOutstandingValue)} future merchandise liability`,
      icon: TrendingUp,
    },
    {
      label: "Referral bonuses paid",
      value: String(analytics.referralBonusesPaid),
      hint: `${analytics.loyaltyPointsReversed.toLocaleString()} points reversed after refunds`,
      icon: Users,
    },
    {
      label: "Customer photos live",
      value: String(analytics.photosPublished),
      hint: `${analytics.photosPending} waiting for moderation`,
      icon: Camera,
    },
    {
      label: "Journal posts live",
      value: String(analytics.journalPublished),
      hint: `${analytics.journalDrafts} draft${analytics.journalDrafts === 1 ? "" : "s"}`,
      icon: BookOpen,
    },
  ];

  const attention: Array<{ text: string; href: string; linkLabel: string }> = [];
  if (analytics.pendingProofs > 0)
    attention.push({
      text: `${analytics.pendingProofs} payment proof${analytics.pendingProofs === 1 ? "" : "s"} waiting for your verification. Faster checks mean faster shipping.`,
      href: ROUTES.ADMIN_ORDERS,
      linkLabel: "Review orders",
    });
  if (analytics.awaitingPayment > 0)
    attention.push({
      text: `${analytics.awaitingPayment} order${analytics.awaitingPayment === 1 ? " is" : "s are"} still waiting on payment inside the 24 hour window. Reminder emails go out automatically at 6h and 20h.`,
      href: ROUTES.ADMIN_ORDERS,
      linkLabel: "View orders",
    });
  if (analytics.outOfStockVariants > 0)
    attention.push({
      text: `${analytics.outOfStockVariants} variant${analytics.outOfStockVariants === 1 ? " is" : "s are"} out of stock. ${analytics.backInStockSignupsPending} customer${analytics.backInStockSignupsPending === 1 ? " is" : "s are"} waiting for an alert.`,
      href: ROUTES.ADMIN_PRODUCTS,
      linkLabel: "Check stock",
    });
  if (analytics.abandonedCarts > 0)
    attention.push({
      text: `${analytics.abandonedCarts} cart${analytics.abandonedCarts === 1 ? " has" : "s have"} been sitting untouched for over a day. A reminder email has gone (or will go) to each owner.`,
      href: ROUTES.ADMIN_CUSTOMERS,
      linkLabel: "View customers",
    });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Performance"
        title="Analytics"
        description="How the funnel is performing: orders placed, payments completed, carts left behind, and stock that needs attention."
      />

      {attention.length > 0 && (
        <Card className="brand-sheen border-amber-200/80 bg-amber-50/80 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2.5 tracking-tight text-amber-950">
              <AlertTriangle className="size-5" aria-hidden /> Needs attention
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {attention.map((item) => (
              <div key={item.text} className="flex flex-wrap items-center justify-between gap-3">
                <p className="max-w-2xl text-sm leading-relaxed text-amber-950">{item.text}</p>
                <Link
                  href={item.href}
                  className="shrink-0 rounded-full bg-neutral-100/70 px-3.5 py-1.5 text-sm font-bold text-amber-950 shadow-sm ring-1 ring-amber-300/70 transition-all hover:-translate-y-px hover:bg-neutral-100"
                >
                  {item.linkLabel}
                </Link>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} stat={stat} />
        ))}
      </div>

      <div>
        <div className="mb-3">
          <h2 className="font-serif text-2xl tracking-tight text-neutral-950">Tier 3 impact</h2>
          <p className="text-sm text-neutral-500">
            Bundles, loyalty, referrals, customer photos, and journal output since launch.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {tier3Stats.map((stat) => (
            <StatCard key={stat.label} stat={stat} />
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-4 text-sm">
          <Link href={ROUTES.ADMIN_BUNDLES} className="font-semibold text-rose-300 underline-offset-4 hover:underline">
            Manage bundles
          </Link>
          <Link href={ROUTES.ADMIN_PHOTOS} className="font-semibold text-rose-300 underline-offset-4 hover:underline">
            Moderate photos
          </Link>
          <Link href={ROUTES.ADMIN_POSTS} className="font-semibold text-rose-300 underline-offset-4 hover:underline">
            Manage journal posts
          </Link>
        </div>
      </div>

      <div>
        <div className="mb-3">
          <h2 className="font-serif text-2xl tracking-tight text-neutral-950">Funnel and automation health</h2>
          <p className="text-sm text-neutral-500">
            First-party storefront events from the last 30 days, plus the latest daily sweep and
            email outcomes. We store counts and event types only, with no IP addresses or email
            recipients in these logs.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {observabilityStats.map((stat) => (
            <StatCard key={stat.label} stat={stat} />
          ))}
        </div>

        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="size-5 text-rose-400" aria-hidden />
                Latest automation runs
              </CardTitle>
            </CardHeader>
            <CardContent>
              {observability.latestRuns.length === 0 ? (
                <p className="text-sm text-neutral-500">
                  No automation runs recorded yet. The next daily cron run will appear here.
                </p>
              ) : (
                <ul className="divide-y divide-rose-100/70">
                  {observability.latestRuns.slice(0, 10).map((run) => (
                    <li key={run.id} className="py-3 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-neutral-950">{run.jobName}</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider shadow-sm ring-1 ring-inset ${
                            run.status === "SUCCESS"
                              ? "bg-emerald-100 text-emerald-950 ring-emerald-300/70"
                              : run.status === "FAILED"
                                ? "bg-red-100 text-red-900 ring-red-300/70"
                                : "bg-amber-100 text-amber-950 ring-amber-300/70"
                          }`}
                        >
                          {run.status}
                        </span>
                        <span className="ml-auto text-xs text-neutral-500">
                          {formatDateTime(run.startedAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-neutral-500">{formatCounts(run.counts)}</p>
                      {run.errorMessage && (
                        <p className="mt-1 line-clamp-2 text-xs text-red-700">{run.errorMessage}</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="size-5 text-rose-400" aria-hidden />
                Email health
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-2xl bg-emerald-50 px-3 py-3.5 ring-1 ring-emerald-200">
                  <p className="font-serif text-2xl font-semibold tracking-tight text-emerald-950">
                    {observability.emailSent30d.toLocaleString()}
                  </p>
                  <p className="text-xs text-emerald-800">Sent</p>
                </div>
                <div className="rounded-2xl bg-red-50 px-3 py-3.5 ring-1 ring-red-200">
                  <p className="font-serif text-2xl font-semibold tracking-tight text-red-800">
                    {observability.emailFailed30d.toLocaleString()}
                  </p>
                  <p className="text-xs text-red-700">Failed</p>
                </div>
                <div className="rounded-2xl bg-cream px-3 py-3.5 ring-1 ring-neutral-200">
                  <p className="font-serif text-2xl font-semibold tracking-tight text-neutral-900">
                    {observability.emailSkipped30d.toLocaleString()}
                  </p>
                  <p className="text-xs text-neutral-600">Skipped</p>
                </div>
              </div>
              {observability.latestEmailFailures.length > 0 ? (
                <ul className="mt-4 divide-y divide-rose-100/70">
                  {observability.latestEmailFailures.slice(0, 5).map((failure, index) => (
                    <li key={`${failure.createdAt}-${index}`} className="py-2.5 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-neutral-950">{failure.triggerName}</span>
                        <span className="ml-auto text-xs text-neutral-500">
                          {formatDateTime(failure.createdAt)}
                        </span>
                      </div>
                      {failure.errorMessage && (
                        <p className="mt-0.5 line-clamp-2 text-xs text-red-700">
                          {failure.errorMessage}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-sm text-neutral-500">
                  No failed email deliveries recorded. Successful sends and provider skips are
                  counted above.
                </p>
              )}
              {observability.topProductViews.length > 0 && (
                <div className="mt-4 border-t border-rose-800/80 pt-3.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                    Most viewed products
                  </p>
                  <p className="mt-1 text-sm text-neutral-600">
                    {observability.topProductViews
                      .map((product) => `${product.productName} (${product.count})`)
                      .join(" · ")}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="overflow-hidden border-rose-800/80 shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2.5 tracking-tight">
            <CreditCard className="size-5 text-rose-400" aria-hidden />
            Best sellers (paid orders)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {analytics.topProducts.length > 0 ? (
            <ol className="divide-y divide-rose-100/70">
              {analytics.topProducts.map((product, index) => (
                <li key={product.id} className="flex items-center gap-3 py-3 text-sm">
                  <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${index === 0 ? "bg-rose-800 text-white shadow-soft" : "bg-rose-900 text-rose-200"}`}>
                    {index + 1}
                  </span>
                  {product.slug ? (
                    <Link
                      href={ROUTE_BUILDERS.product(product.id, product.slug)}
                      className="min-w-0 flex-1 truncate font-medium text-neutral-950 underline-offset-4 hover:underline"
                    >
                      {product.name}
                    </Link>
                  ) : (
                    <span className="min-w-0 flex-1 truncate font-medium text-neutral-950">
                      {product.name}
                    </span>
                  )}
                  <span className="shrink-0 text-neutral-600">
                    {product.unitsSold} sold
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="py-4 text-sm text-neutral-500">
              No paid sales yet. Best sellers appear here after the first verified orders.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
