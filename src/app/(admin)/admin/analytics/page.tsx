import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  BellRing,
  Clock3,
  CreditCard,
  DollarSign,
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
import {
  EMPTY_ANALYTICS,
  getAdminAnalytics,
  type AdminAnalytics,
} from "@/features/admin/queries-analytics";
import { requireAdminPage } from "@/features/admin/guards";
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
    <Card>
      <CardContent className="flex items-start gap-3 px-5 py-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-700">
          <stat.icon className="size-5" aria-hidden />
        </span>
        <span className="min-w-0">
          <span className="block text-xs font-medium uppercase tracking-wide text-neutral-500">
            {stat.label}
          </span>
          <span className="mt-0.5 block truncate text-xl font-semibold text-neutral-950">
            {stat.value}
          </span>
          {stat.hint && <span className="mt-0.5 block text-xs text-neutral-500">{stat.hint}</span>}
        </span>
      </CardContent>
    </Card>
  );
}

/** Funnel and operations snapshot: sales, payments, carts, stock, reviews. */
export default async function AdminAnalyticsPage() {
  await requireAdminPage();
  const analytics: AdminAnalytics = await getAdminAnalytics().catch(() => EMPTY_ANALYTICS);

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
      <div>
        <h1 className="font-serif text-3xl text-neutral-950">Analytics</h1>
        <p className="mt-1 text-sm text-neutral-500">
          How the funnel is performing: orders placed, payments completed, carts left behind, and
          stock that needs attention.
        </p>
      </div>

      {attention.length > 0 && (
        <Card className="border-amber-200 bg-amber-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-900">
              <AlertTriangle className="size-5" aria-hidden /> Needs attention
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {attention.map((item) => (
              <div key={item.text} className="flex flex-wrap items-center justify-between gap-3">
                <p className="max-w-2xl text-sm leading-relaxed text-amber-900">{item.text}</p>
                <Link
                  href={item.href}
                  className="shrink-0 text-sm font-semibold text-amber-900 underline underline-offset-4 hover:text-amber-950"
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
          <h2 className="font-serif text-xl text-neutral-950">Tier 3 impact</h2>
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
          <Link href={ROUTES.ADMIN_BUNDLES} className="font-medium text-rose-700 underline-offset-4 hover:underline">
            Manage bundles
          </Link>
          <Link href={ROUTES.ADMIN_PHOTOS} className="font-medium text-rose-700 underline-offset-4 hover:underline">
            Moderate photos
          </Link>
          <Link href={ROUTES.ADMIN_POSTS} className="font-medium text-rose-700 underline-offset-4 hover:underline">
            Manage journal posts
          </Link>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="size-5 text-rose-700" aria-hidden />
            Best sellers (paid orders)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {analytics.topProducts.length > 0 ? (
            <ol className="divide-y divide-neutral-100">
              {analytics.topProducts.map((product, index) => (
                <li key={product.id} className="flex items-center gap-3 py-3 text-sm">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-xs font-semibold text-neutral-700">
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
