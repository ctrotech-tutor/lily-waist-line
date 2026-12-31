import type { Metadata } from "next";
import { Mail, PackageSearch, Ruler } from "lucide-react";

export const metadata: Metadata = {
  title: "Contact — Lily Waist Line",
  description: "Get in touch with the Lily Waist Line support team about orders, sizing, and returns.",
};

const TOPICS = [
  {
    icon: PackageSearch,
    title: "Order questions",
    text: "Include your order number (it starts with LWL-) and we'll check payment, processing, and tracking status for you. You'll find live status on your orders page any time.",
  },
  {
    icon: Ruler,
    title: "Sizing help",
    text: "Between sizes? For High compression we recommend sizing up; for Light and Medium, your usual clothing size is a great starting point. Tell us your usual size and how you'd like the fit to feel and we'll advise.",
  },
  {
    icon: Mail,
    title: "Returns & exchanges",
    text: "Changed your mind about the size or compression? Reach out within 30 days of delivery and we'll walk you through the return process (unworn items with tags attached).",
  },
] as const;

export default function ContactPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl tracking-tight text-neutral-950 sm:text-4xl">Contact us</h1>
        <p className="mt-3 leading-relaxed text-neutral-700">
          Email us at{" "}
          <a
            href="mailto:support@lilywaistline.com"
            className="font-medium text-rose-700 underline-offset-4 hover:underline"
          >
            support@lilywaistline.com
          </a>{" "}
          and we&apos;ll reply within one business day.
        </p>
      </div>

      <div className="space-y-4">
        {TOPICS.map((topic) => (
          <div key={topic.title} className="flex gap-4 rounded-2xl border border-neutral-200 bg-white p-5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-700">
              <topic.icon className="size-5" aria-hidden />
            </span>
            <span>
              <h2 className="font-medium text-neutral-950">{topic.title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-neutral-600">{topic.text}</p>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
