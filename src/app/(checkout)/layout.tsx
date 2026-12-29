import { SiteHeader } from "@/components/layout/site-header";

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-neutral-50">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-5 py-8 lg:py-10">{children}</main>
    </div>
  );
}
