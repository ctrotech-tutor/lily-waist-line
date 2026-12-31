import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, Banknote, ChevronLeft, Clock3, Mail, MapPin, Phone, ShoppingBag, Sparkles } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AdminStatCard } from "@/features/admin/components/admin-kit";
import { requireAdminPage } from "@/features/admin/guards";
import { CustomerLoyaltyPanel } from "@/features/admin/components/customer-loyalty-panel";
import { getAdminCustomerById } from "@/features/admin/queries-customers";
import { formatPrice } from "@/features/catalog/pricing";
import {
  FulfillmentStatusBadge,
  PaymentStatusBadge,
} from "@/features/orders/components/status-badges";
import { ROUTES } from "@/lib/config/routes";

export const metadata: Metadata = { title: "Admin customer" };
export const dynamic = "force-dynamic";

interface AdminCustomerDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminCustomerDetailPage({ params }: AdminCustomerDetailPageProps) {
  const { id } = await params;
  await requireAdminPage();

  const customer = await getAdminCustomerById(id).catch(() => null);
  if (!customer) notFound();

  const stats = [
    { label: "Orders", value: String(customer.stats.orderCount), icon: ShoppingBag },
    { label: "Total spent (paid)", value: formatPrice(customer.stats.totalSpent), icon: Banknote },
    { label: "Pending payment", value: String(customer.stats.pendingOrders), icon: Clock3 },
    { label: "Saved addresses", value: String(customer.stats.addressCount), icon: MapPin },
    {
      label: "Loyalty points",
      value: `${customer.loyalty.points.toLocaleString()} (${formatPrice(customer.loyalty.pointsValue)})`,
      icon: Sparkles,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={ROUTES.ADMIN_CUSTOMERS}
          className="inline-flex items-center gap-1 rounded-full border border-rose-700 bg-neutral-100 px-4 py-2 text-sm font-semibold text-rose-300 shadow-card transition-all duration-200 hover:-translate-y-px hover:bg-rose-900"
        >
          <ChevronLeft className="size-4" aria-hidden /> All customers
        </Link>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <h1 className="font-serif text-4xl tracking-tight text-neutral-950">{customer.fullName}</h1>
          {customer.emailVerified ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-950 shadow-sm ring-1 ring-emerald-300/70">
              <BadgeCheck className="size-3.5" aria-hidden /> Email verified
            </span>
          ) : (
            <span className="inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-950 shadow-sm ring-1 ring-amber-300/70">
              Unverified
            </span>
          )}
          {!customer.isActive && (
            <span className="inline-flex rounded-full bg-cream px-3 py-1 text-xs font-bold text-neutral-700 ring-1 ring-neutral-300/80">
              Inactive
            </span>
          )}
        </div>
        <div className="mt-2 space-y-1 text-sm text-neutral-500">
          <p className="flex items-center gap-2">
            <Mail className="size-4" aria-hidden /> {customer.email}
          </p>
          {customer.phone && (
            <p className="flex items-center gap-2">
              <Phone className="size-4" aria-hidden /> {customer.phone}
            </p>
          )}
          <p>
            Customer since{" "}
            {new Date(customer.createdAt).toLocaleDateString("en-US", {
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <AdminStatCard key={stat.label} label={stat.label} value={stat.value} icon={stat.icon} />
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <Card className="overflow-hidden border-rose-800/80 shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-3 tracking-tight">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-rose-900 text-rose-300">
                <ShoppingBag className="size-4.5" aria-hidden />
              </span>
              Order history
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {customer.orders.length === 0 ? (
              <p className="px-5 pb-5 text-sm text-neutral-500">No orders yet.</p>
            ) : (
              <ul className="divide-y divide-rose-100/70">
                {customer.orders.map((order) => (
                  <li key={order.id}>
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 transition-colors hover:bg-rose-900/60"
                    >
                      <span className="font-semibold text-neutral-950">{order.orderNumber}</span>
                      <span className="text-xs text-neutral-500">
                        {new Date(order.createdAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}{" "}
                        · {order.itemCount} {order.itemCount === 1 ? "item" : "items"}
                      </span>
                      <span className="ml-auto flex items-center gap-1.5">
                        <PaymentStatusBadge status={order.paymentStatus} />
                        <FulfillmentStatusBadge status={order.fulfillmentStatus} />
                      </span>
                      <span className="font-serif text-lg font-semibold tracking-tight text-rose-950">
                        {formatPrice(order.total)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="border-rose-800/80 shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-3 tracking-tight">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-rose-900 text-rose-300">
                <MapPin className="size-4.5" aria-hidden />
              </span>
              Addresses
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {customer.addresses.length === 0 ? (
              <p className="text-sm text-neutral-500">No saved addresses.</p>
            ) : (
              customer.addresses.map((address) => (
                <div key={address.id} className="rounded-2xl border border-rose-800 bg-blush/40 px-4 py-3.5 text-sm">
                  <p className="font-medium text-neutral-950">
                    {address.label ? `${address.label} · ` : ""}
                    {address.firstName} {address.lastName}
                    {address.isDefault && (
                      <span className="ml-2 rounded-full bg-rose-800 px-2.5 py-0.5 text-xs font-bold text-white shadow-sm">
                        Default
                      </span>
                    )}
                  </p>
                  <p className="text-neutral-600">
                    {address.addressLine1}
                    {address.addressLine2 ? `, ${address.addressLine2}` : ""}
                    <br />
                    {address.city}, {address.state} {address.postalCode} · {address.country}
                  </p>
                  {address.phone && <p className="text-neutral-500">Phone: {address.phone}</p>}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="border-rose-800/80 shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 tracking-tight">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-rose-900 text-rose-300">
                  <Sparkles className="size-4.5" aria-hidden />
                </span>
                Loyalty
              </CardTitle>
            </CardHeader>
            <CardContent>
              <CustomerLoyaltyPanel loyalty={customer.loyalty} userId={customer.id} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
