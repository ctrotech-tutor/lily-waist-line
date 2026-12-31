import type { Metadata } from "next";
import { CreditCard } from "lucide-react";

import { AdminPageHeader } from "@/features/admin/components/admin-kit";
import { DangerZone } from "@/features/admin/components/danger-zone";
import { PaymentSettingsForm } from "@/features/admin/components/payment-settings-form";
import { requireAdminPage } from "@/features/admin/guards";
import { getPaymentConfigurations } from "@/features/payments/queries";

export const metadata: Metadata = { title: "Admin settings" };
export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requireAdminPage();
  const configs = await getPaymentConfigurations().catch(() => []);
  const cashApp = configs.find((config) => config.paymentMethod === "CASH_APP");
  const paypal = configs.find((config) => config.paymentMethod === "PAYPAL");

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <AdminPageHeader
        eyebrow="Configuration"
        title="Settings"
        description="Payment destinations customers use at checkout, plus data tools."
      />

      <section className="rounded-[1.5rem] border border-rose-800/80 bg-neutral-100 p-6 shadow-soft">
        <h2 className="mb-5 flex items-center gap-3 font-serif text-2xl tracking-tight text-neutral-950">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-rose-900 text-rose-300">
            <CreditCard className="size-4.5" aria-hidden />
          </span>
          Payment methods
        </h2>
        <PaymentSettingsForm
          initial={{
            cashAppEnabled: cashApp?.enabled ?? false,
            cashAppHandle: cashApp?.cashAppHandle ?? "",
            paypalEnabled: paypal?.enabled ?? false,
            paypalEmail: paypal?.paypalEmail ?? "",
            paypalHandle: paypal?.paypalHandle ?? "",
          }}
        />
      </section>

      <DangerZone />
    </div>
  );
}
