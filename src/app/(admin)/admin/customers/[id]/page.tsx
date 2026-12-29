import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, ChevronLeft, Mail, MapPin, Phone, ShoppingBag, Sparkles } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
    { label: "Orders", value: String(customer.stats.orderCount) },
    { label: "Total spent (paid)", value: formatPrice(customer.stats.totalSpent) },
    { label: "Pending payment", value: String(customer.stats.pendingOrders) },
    { label: "Saved addresses", value: String(customer.stats.addressCount) },
    {
      label: "Loyalty points",
      value: `${customer.loyalty.points.toLocaleString()} (${formatPrice(customer.loyalty.pointsValue)})`,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={ROUTES.ADMIN_CUSTOMERS}
          className="inline-flex items-center gap-1 text-sm font-medium text-rose-700 hover:underline"
        >
          <ChevronLeft className="size-4" aria-hidden /> All customers
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="font-serif text-3xl text-neutral-950">{customer.fullName}</h1>
          {customer.emailVerified ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-900">
              <BadgeCheck className="size-3.5" aria-hidden /> Email verified
            </span>
          ) : (
            <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900">
              Unverified
            </span>
          )}
          {!customer.isActive && (
            <span className="inline-flex rounded-full bg-neutral-200 px-2.5 py-1 text-xs font-semibold text-neutral-600">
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
          <Card key={stat.label}>
            <CardContent className="pt-5">
              <p className="text-sm text-neutral-500">{stat.label}</p>
              <p className="mt-1 text-2xl font-semibold text-neutral-950">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShoppingBag className="size-5 text-neutral-400" aria-hidden /> Order history
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {customer.orders.length === 0 ? (
              <p className="px-5 pb-5 text-sm text-neutral-500">No orders yet.</p>
            ) : (
              <ul className="divide-y divide-neutral-100">
                {customer.orders.map((order) => (
                  <li key={order.id}>
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 transition-colors hover:bg-neutral-50"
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
                      <span className="font-semibold text-neutral-950">
                        {formatPrice(order.total)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="size-5 text-neutral-400" aria-hidden /> Addresses
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {customer.addresses.length === 0 ? (
              <p className="text-sm text-neutral-500">No saved addresses.</p>
            ) : (
              customer.addresses.map((address) => (
                <div key={address.id} className="rounded-xl bg-neutral-50 px-4 py-3 text-sm">
                  <p className="font-medium text-neutral-950">
                    {address.label ? `${address.label} · ` : ""}
                    {address.firstName} {address.lastName}
                    {address.isDefault && (
                      <span className="ml-2 rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-800">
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
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="size-5 text-neutral-400" aria-hidden /> Loyalty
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
