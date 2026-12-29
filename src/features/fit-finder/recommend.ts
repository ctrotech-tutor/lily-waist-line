/**
 * Fit-finder recommendation logic. Pure + unit-tested: the quiz collects
 * answers, this module turns them into a collection, compression level,
 * and size. Size ranges mirror the /size-guide chart.
 */

export type FitGoal = "postpartum" | "everyday" | "sculpt";
export type FitExperience = "new" | "experienced";
export type FitFeel = "light" | "medium" | "high";
export type CompressionLevel = "LIGHT" | "MEDIUM" | "HIGH";

export interface FitAnswers {
  goal: FitGoal;
  experience: FitExperience;
  feel: FitFeel;
  /** Natural waist in inches, when provided. */
  waistInches: number | null;
  /** Usual clothing size fallback (S to XL), when no measurement given. */
  usualSize: string | null;
}

export interface FitRecommendation {
  collectionSlug: FitGoal;
  compressionLevel: CompressionLevel;
  /** True when a first-time wearer picked High and we suggested Medium. */
  compressionAdjusted: boolean;
  size: string | null;
  notes: string[];
}

const GOALS: readonly FitGoal[] = ["postpartum", "everyday", "sculpt"];
const EXPERIENCES: readonly FitExperience[] = ["new", "experienced"];
const FEELS: readonly FitFeel[] = ["light", "medium", "high"];
const KNOWN_SIZES = ["S", "M", "L", "XL"];

/**
 * Size for a natural-waist measurement. Ranges: S 26-28, M 29-31,
 * L 32-34, XL 35-38 inches. In High compression, the top half inch of a
 * range sizes up (matching the size-guide advice).
 */
export function sizeForWaist(
  waistInches: number,
  compressionLevel: CompressionLevel = "MEDIUM",
): string {
  const waist = waistInches;
  const sizeUp = compressionLevel === "HIGH";
  if (waist < 26) return "S";
  if (waist <= 28) return sizeUp && waist >= 27.5 ? "M" : "S";
  if (waist <= 31) return sizeUp && waist >= 30.5 ? "L" : "M";
  if (waist <= 34) return sizeUp && waist >= 33.5 ? "XL" : "L";
  return "XL";
}

/** First-time wearers who pick the firmest feel start at Medium. */
export function recommendCompression(
  experience: FitExperience,
  feel: FitFeel,
): { level: CompressionLevel; adjusted: boolean } {
  if (feel === "light") return { level: "LIGHT", adjusted: false };
  if (feel === "medium") return { level: "MEDIUM", adjusted: false };
  if (experience === "new") return { level: "MEDIUM", adjusted: true };
  return { level: "HIGH", adjusted: false };
}

export function buildRecommendation(answers: FitAnswers): FitRecommendation {
  const { level, adjusted } = recommendCompression(answers.experience, answers.feel);
  const notes: string[] = [];

  if (answers.goal === "postpartum") {
    notes.push(
      "Check with your healthcare provider before wearing shapewear postpartum, and build up wearing time gradually.",
    );
  }
  if (adjusted) {
    notes.push(
      "You picked our firmest feel, which is a lot for a first trainer. Most new wearers are happiest starting at Medium, then sizing their feel up next time.",
    );
  }
  if (answers.experience === "new") {
    notes.push(
      "Start with a few hours a day and build up as it starts to feel natural. Snug and supportive is right; painful never is.",
    );
  }

  let size: string | null = null;
  if (answers.waistInches !== null) {
    size = sizeForWaist(answers.waistInches, level);
    if (answers.waistInches < 26) {
      notes.push(
        "Your measurement sits below our smallest listed range, so we picked S. If between sizes still feels uncertain, email us and we will confirm before you order.",
      );
    }
    if (answers.waistInches > 38) {
      notes.push(
        "Your measurement is above our largest listed range, so we picked XL. Email us your measurement and we will confirm the fit before you order.",
      );
    }
  } else if (answers.usualSize) {
    size = answers.usualSize;
    notes.push(
      "Sized by your usual clothing size. A quick waist measurement still beats guessing: our size guide takes one minute and prevents most exchanges.",
    );
  } else {
    notes.push(
      "We could not size you without a measurement or usual size. The size guide shows exactly how to measure, and the product page lets you switch sizes before ordering.",
    );
  }

  return {
    collectionSlug: answers.goal,
    compressionLevel: level,
    compressionAdjusted: adjusted,
    size,
    notes,
  };
}

function firstParam(
  params: Record<string, string | string[] | undefined>,
  key: string,
): string | undefined {
  const value = params[key];
  const raw = Array.isArray(value) ? value[0] : value;
  return raw?.trim() ? raw.trim() : undefined;
}

/**
 * Parse + validate fit-finder URL params. Returns null unless the three
 * core answers are present and valid (waist/size stay optional).
 */
export function parseFitAnswers(
  params: Record<string, string | string[] | undefined>,
): FitAnswers | null {
  const goal = firstParam(params, "goal")?.toLowerCase() as FitGoal | undefined;
  const experience = firstParam(params, "exp")?.toLowerCase() as FitExperience | undefined;
  const feel = firstParam(params, "feel")?.toLowerCase() as FitFeel | undefined;
  if (!goal || !GOALS.includes(goal)) return null;
  if (!experience || !EXPERIENCES.includes(experience)) return null;
  if (!feel || !FEELS.includes(feel)) return null;

  const waistRaw = firstParam(params, "waist");
  let waistInches: number | null = null;
  if (waistRaw) {
    const parsed = Number(waistRaw);
    if (Number.isFinite(parsed) && parsed >= 18 && parsed <= 60) {
      waistInches = Math.round(parsed * 10) / 10;
    }
  }

  const sizeRaw = firstParam(params, "size")?.toUpperCase();
  const usualSize = sizeRaw && KNOWN_SIZES.includes(sizeRaw) ? sizeRaw : null;

  return { goal, experience, feel, waistInches, usualSize };
}

/** Human label for a compression level, e.g. MEDIUM -> "Medium". */
export function compressionLabel(level: CompressionLevel): string {
  return level.charAt(0) + level.slice(1).toLowerCase();
}
