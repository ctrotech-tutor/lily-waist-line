"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Ruler, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { trackStorefrontEvent } from "@/features/observability/client";
import { ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

type Goal = "postpartum" | "everyday" | "sculpt";
type Experience = "new" | "experienced";

interface Option {
  value: string;
  title: string;
  detail: string;
}

const GOAL_OPTIONS: Option[] = [
  {
    value: "postpartum",
    title: "After baby recovery",
    detail: "Gentle support while your body heals and settles.",
  },
  {
    value: "everyday",
    title: "Everyday shaping",
    detail: "Comfortable smoothing for work, errands, and long days.",
  },
  {
    value: "sculpt",
    title: "Maximum sculpt",
    detail: "Our firmest hold and the most visible waist smoothing.",
  },
];

const EXPERIENCE_OPTIONS: Option[] = [
  {
    value: "new",
    title: "Brand new to waist trainers",
    detail: "Start gentle. We will cap the firmness until you know the feel.",
  },
  {
    value: "experienced",
    title: "I have worn shapewear before",
    detail: "You know the feel. Pick exactly how firm you like it.",
  },
];

const FEEL_OPTIONS: Option[] = [
  {
    value: "light",
    title: "Light and gentle",
    detail: "Light structure more than a squeeze. Easiest all-day wear.",
  },
  {
    value: "medium",
    title: "Firm and supportive",
    detail: "Noticeable hold and smoothing. The all-rounder most people love.",
  },
  {
    value: "high",
    title: "Snug and sculpted",
    detail: "The firmest level, with the strongest sculpt from the first wear.",
  },
];

const SIZE_OPTIONS = ["S", "M", "L", "XL"];
const TOTAL_STEPS = 4;

function OptionCard({
  option,
  selected,
  onSelect,
}: {
  option: Option;
  selected: boolean;
  onSelect: (value: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(option.value)}
      aria-pressed={selected}
      className={cn(
        "w-full rounded-[1.35rem] border px-5 py-4 text-left transition-all duration-200 hover:-translate-y-px",
        selected
          ? "border-rose-700 bg-rose-900 shadow-card ring-1 ring-rose-700/25"
          : "border-neutral-200 bg-neutral-100 shadow-card hover:border-rose-300 hover:shadow-soft",
      )}
    >
      <span className="flex items-start justify-between gap-3">
        <span>
          <span className="block font-semibold text-neutral-950">{option.title}</span>
          <span className="mt-0.5 block text-sm leading-relaxed text-neutral-600">{option.detail}</span>
        </span>
        <span
          aria-hidden
          className={cn(
            "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border transition-colors",
            selected
              ? "border-rose-800 bg-rose-800 text-white"
              : "border-neutral-300 bg-neutral-100 text-transparent",
          )}
        >
          <Check className="size-3.5" />
        </span>
      </span>
    </button>
  );
}

const STEP_TITLES = [
  "What is your main goal?",
  "Have you worn a waist trainer before?",
  "How firm do you want it to feel?",
  "Your size (optional but best)",
] as const;

/** 30-second fit finder: four short steps, then a personalized result page. */
export function FitQuiz() {
  const router = useRouter();
  const [step, setStep] = React.useState(0);
  const [goal, setGoal] = React.useState<Goal | null>(null);
  const [experience, setExperience] = React.useState<Experience | null>(null);
  const [feel, setFeel] = React.useState<string | null>(null);
  const [waist, setWaist] = React.useState("");
  const [usualSize, setUsualSize] = React.useState<string | null>(null);
  const [waistError, setWaistError] = React.useState<string | null>(null);
  const startedRef = React.useRef(false);

  const markStarted = (stepName: string) => {
    if (startedRef.current) return;
    startedRef.current = true;
    trackStorefrontEvent({
      eventType: "fit_finder_started",
      path: ROUTES.FIT_FINDER,
      metadata: { step: stepName, source: "fit_finder" },
    });
  };

  const canContinue =
    step === 0 ? goal !== null : step === 1 ? experience !== null : step === 2 ? feel !== null : true;

  const handleContinue = () => {
    if (step < TOTAL_STEPS - 1) {
      setStep(step + 1);
      return;
    }
    const params = new URLSearchParams();
    if (goal) params.set("goal", goal);
    if (experience) params.set("exp", experience);
    if (feel) params.set("feel", feel);
    const waistValue = Number(waist);
    if (waist.trim() && Number.isFinite(waistValue) && waistValue >= 18 && waistValue <= 60) {
      params.set("waist", String(waistValue));
    } else if (usualSize) {
      params.set("size", usualSize);
    }
    trackStorefrontEvent({
      eventType: "fit_finder_completed",
      path: ROUTES.FIT_FINDER,
      metadata: {
        source: "fit_finder",
        ...(goal ? { goal } : {}),
        ...(experience ? { experience } : {}),
        ...(feel ? { feel } : {}),
        hasWaist: Boolean(waist.trim()),
        hasSize: Boolean(usualSize),
      },
    });
    router.push(`${ROUTES.FIT_FINDER}?${params.toString()}`);
  };

  const handleWaistChange = (value: string) => {
    setWaist(value);
    if (!value.trim()) {
      setWaistError(null);
      return;
    }
    const parsed = Number(value);
    setWaistError(
      Number.isFinite(parsed) && parsed >= 18 && parsed <= 60
        ? null
        : "Enter a waist between 18 and 60 inches, or leave this blank and pick your usual size.",
    );
  };

  return (
    <div className="mx-auto w-full max-w-2xl rounded-[2rem] border border-rose-800 bg-neutral-100 p-6 shadow-soft sm:p-8">
      <div className="mb-6">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-[0.16em] text-rose-300">
          <span>
            Step {step + 1} of {TOTAL_STEPS}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="size-3.5 text-rose-400" aria-hidden />
            About 30 seconds
          </span>
        </div>
        <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-rose-900">
          <div
            className="h-full rounded-full bg-rose-700 transition-all duration-300"
            style={{ width: `${((step + 1) / TOTAL_STEPS) * 100}%` }}
          />
        </div>
      </div>

      <h2 className="font-serif text-[1.75rem] leading-tight text-neutral-950">{STEP_TITLES[step]}</h2>

      <div className="mt-5 space-y-3">
        {step === 0 &&
          GOAL_OPTIONS.map((option) => (
            <OptionCard
              key={option.value}
              option={option}
              selected={goal === option.value}
              onSelect={(value) => { markStarted("goal"); setGoal(value as Goal); }}
            />
          ))}

        {step === 1 &&
          EXPERIENCE_OPTIONS.map((option) => (
            <OptionCard
              key={option.value}
              option={option}
              selected={experience === option.value}
              onSelect={(value) => { markStarted("experience"); setExperience(value as Experience); }}
            />
          ))}

        {step === 2 &&
          FEEL_OPTIONS.map((option) => (
            <OptionCard
              key={option.value}
              option={option}
              selected={feel === option.value}
              onSelect={(value) => { markStarted("feel"); setFeel(value); }}
            />
          ))}

        {step === 3 && (
          <div className="space-y-5 rounded-[1.35rem] border border-rose-800 bg-blush/40 px-5 py-5">
            <div>
              <label htmlFor="fit-waist" className="flex items-center gap-2 text-sm font-semibold text-neutral-950">
                <Ruler className="size-4 text-rose-400" aria-hidden />
                Waist measurement in inches
              </label>
              <p className="mt-1 text-sm leading-relaxed text-neutral-600">
                Natural waist, narrowest point just above your belly button, tape snug but not
                tight. Not sure? Skip this and pick your usual size below instead.
              </p>
              <input
                id="fit-waist"
                type="number"
                inputMode="decimal"
                min={18}
                max={60}
                step="0.5"
                value={waist}
                onChange={(event) => handleWaistChange(event.target.value)}
                placeholder="e.g. 30"
                className="mt-3 w-full max-w-44 rounded-2xl border border-neutral-300 bg-neutral-100 px-4 py-3 text-base shadow-card outline-none transition-all placeholder:text-neutral-500 hover:border-rose-300 focus-visible:border-rose-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-600/20"
              />
              {waistError && <p className="mt-2 text-sm text-rose-400">{waistError}</p>}
            </div>

            <div>
              <p className="text-sm font-semibold text-neutral-950">Or your usual clothing size</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {SIZE_OPTIONS.map((size) => (
                  <button
                    key={size}
                    type="button"
                    aria-pressed={usualSize === size}
                    onClick={() => setUsualSize(usualSize === size ? null : size)}
                    className={cn(
                      "min-w-14 rounded-full border px-4 py-3 text-sm font-bold transition-all hover:-translate-y-px",
                      usualSize === size
                        ? "border-rose-800 bg-rose-800 text-white shadow-soft"
                        : "border-neutral-300 bg-neutral-100 text-neutral-800 hover:border-rose-400 hover:text-rose-200",
                    )}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 flex items-center justify-between">
        <Button
          type="button"
          variant="ghost"
          onClick={() => setStep(Math.max(0, step - 1))}
          disabled={step === 0}
        >
          <ArrowLeft aria-hidden /> Back
        </Button>
        <Button
          type="button"
          onClick={handleContinue}
          disabled={!canContinue || Boolean(waistError)}
          size="lg"
        >
          {step === TOTAL_STEPS - 1 ? "Show my match" : "Continue"}
          <ArrowRight aria-hidden />
        </Button>
      </div>
    </div>
  );
}
