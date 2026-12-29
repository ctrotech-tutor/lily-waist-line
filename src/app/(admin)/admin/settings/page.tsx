import type { Metadata } from "next";

import { DangerZone } from "@/features/admin/components/danger-zone";
import { PaymentSettingsForm } from "@/features/admin/components/payment-settings-form";
import { requireAdminPage } from "@/features/admin/guards";
import { getPaymentConfigurations } from "@/features/payments/queries";

export const metadata: Metadata = { title: "Admin settings — Lily Waist Line" };
export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requireAdminPage();
  const configs = await getPaymentConfigurations().catch(() => []);
  const cashApp = configs.find((config) => config.paymentMethod === "CASH_APP");
  const paypal = configs.find((config) => config.paymentMethod === "PAYPAL");

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <h1 className="font-serif text-3xl text-neutral-950">Settings</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Payment destinations customers use at checkout, plus data tools.
        </p>
      </div>

      <section className="rounded-2xl border border-neutral-200 bg-white p-5">
        <h2 className="mb-4 font-medium text-neutral-950">Payment methods</h2>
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
