import type { Metadata } from "next";
import { ArrowRight, Clock3, Mail, PackageSearch, Ruler } from "lucide-react";

import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Contact",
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
    <div className="space-y-12">
      <div className="max-w-2xl space-y-4">
        <p className="flex items-center gap-3 text-[0.7rem] font-bold uppercase tracking-[0.22em] text-rose-700">
          <span aria-hidden className="h-px w-8 bg-gold" />
          We are listening
        </p>
        <h1 className="font-serif text-4xl leading-[1.08] tracking-tight text-neutral-950 sm:text-5xl">
          Contact <em className="italic text-rose-800">us</em>
        </h1>
        <p className="leading-relaxed text-neutral-600">
          Real humans, helpful answers, and replies within one business day. Choose how we can
          help below, then write to us any time.
        </p>
      </div>

      <div className="brand-sheen flex flex-col items-start justify-between gap-6 rounded-[2rem] border border-rose-100 bg-gradient-to-br from-rose-50 via-white to-blush/50 px-7 py-9 shadow-soft sm:flex-row sm:items-center sm:px-10">
        <div className="space-y-3">
          <Badge variant="gold" className="px-3 py-1.5">
            <Clock3 className="size-3.5" aria-hidden /> Replies within one business day
          </Badge>
          <div>
            <h2 className="font-serif text-2xl tracking-tight text-neutral-950">
              Write to our team
            </h2>
            <p className="mt-1 text-sm text-neutral-600">
              support@lilywaistline.com
            </p>
          </div>
        </div>
        <a
          href="mailto:support@lilywaistline.com"
          className="inline-flex h-13 shrink-0 items-center justify-center gap-2 rounded-full bg-rose-700 px-8 text-base font-semibold text-rose-50 shadow-soft transition-all hover:-translate-y-px hover:bg-rose-800 hover:shadow-lift"
        >
          <Mail className="size-4" aria-hidden /> Email support
          <ArrowRight className="size-4" aria-hidden />
        </a>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {TOPICS.map((topic) => (
          <div
            key={topic.title}
            className="rounded-[1.75rem] border border-neutral-200/80 bg-white p-7 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift"
          >
            <span className="flex size-12 items-center justify-center rounded-full bg-rose-100 text-rose-800">
              <topic.icon className="size-5" aria-hidden />
            </span>
            <h2 className="mt-4 font-serif text-xl tracking-tight text-neutral-950">
              {topic.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600">{topic.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
