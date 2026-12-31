import { AlertCircle, CheckCircle2, Info } from "lucide-react";

import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface FormFieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  children: React.ReactNode;
}

/** Label + control + error/hint wrapper used by all auth/account forms. */
export function FormField({ id, label, error, hint, optional, children }: FormFieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="font-semibold text-neutral-900">
        {label}
        {optional && <span className="ml-1.5 font-normal text-neutral-500">(optional)</span>}
      </Label>
      {children}
      {error ? (
        <p className="text-sm font-medium leading-relaxed text-rose-400" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs leading-relaxed text-neutral-500">{hint}</p>
      ) : null}
    </div>
  );
}

interface FormAlertProps {
  tone: "error" | "success" | "info";
  message: string;
  className?: string;
}

/** Inline form-level alert (server errors, generic success notices). */
export function FormAlert({ tone, message, className }: FormAlertProps) {
  const Icon = tone === "error" ? AlertCircle : tone === "success" ? CheckCircle2 : Info;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-2xl border px-4 py-3.5 text-sm leading-relaxed shadow-sm",
        tone === "error" && "border-rose-700 bg-rose-900/80 text-rose-950",
        tone === "success" && "border-emerald-200 bg-emerald-50 text-emerald-950",
        tone === "info" && "border-rose-700 bg-blush/60 text-rose-950",
        className,
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{message}</span>
    </div>
  );
}
