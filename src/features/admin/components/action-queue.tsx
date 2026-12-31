import Link from "next/link";
import { ArrowRight, CheckCircle2, ListChecks } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import type { ActionQueueItem } from "../queries-action-queue";

const SEVERITY_STYLES: Record<ActionQueueItem["severity"], string> = {
  urgent: "border-red-200 bg-red-50 text-red-900",
  attention: "border-amber-200 bg-amber-50 text-amber-950",
  info: "border-rose-700 bg-blush/60 text-rose-950",
};

const SEVERITY_LABELS: Record<ActionQueueItem["severity"], string> = {
  urgent: "Do today",
  attention: "Needs attention",
  info: "When you can",
};

export function ActionQueue({ items }: { items: ActionQueueItem[] }) {
  return (
    <Card className="border-rose-800/80 shadow-soft">
      <CardHeader>
        <CardTitle className="flex items-center gap-3 tracking-tight">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-rose-900 text-rose-300">
            <ListChecks className="size-4.5" aria-hidden />
          </span>
          Action queue
        </CardTitle>
        <p className="text-sm text-neutral-500">
          The oldest waiting work first, with direct links to finish it.
        </p>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm leading-relaxed text-emerald-950">
            <CheckCircle2 className="size-5 shrink-0" aria-hidden />
            <p>
              <strong>All clear.</strong> No payment proofs, expiring orders, stock alerts, or
              moderation items are waiting right now.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-rose-100/70">
            {items.map((item) => (
              <li key={item.id}>
                <Link
                  href={item.href}
                  className="group flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl px-3 py-3.5 transition-colors hover:bg-rose-900/70"
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-neutral-950">{item.title}</span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider shadow-sm ${SEVERITY_STYLES[item.severity]}`}
                      >
                        {SEVERITY_LABELS[item.severity]}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-sm text-neutral-500">
                      {item.description}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block font-serif text-2xl font-semibold tracking-tight text-rose-950">
                      {item.count}
                    </span>
                    <span className="block text-xs text-neutral-500">{item.ageLabel}</span>
                  </span>
                  <ArrowRight
                    className="size-4 text-neutral-500 transition-transform group-hover:translate-x-0.5 group-hover:text-rose-400"
                    aria-hidden
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
