export const DAY_MS = 24 * 60 * 60 * 1000;

export const POST_DELIVERY_PROMPT_AFTER_DAYS = 3;
export const LOYALTY_REMINDER_AFTER_DAYS = 45;
export const LOYALTY_REMINDER_COOLDOWN_DAYS = 30;
export const LOYALTY_REMINDER_MIN_POINTS = 100;

type DateLike = Date | string | null | undefined;

function time(value: DateLike): number | null {
  if (!value) return null;
  const parsed = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return Number.isFinite(parsed) ? parsed : null;
}

export function isPostDeliveryPromptDue(input: {
  deliveredAt: DateLike;
  promptSentAt: DateLike;
  alreadyEngaged?: boolean;
  now: Date;
}): boolean {
  if (input.promptSentAt || input.alreadyEngaged) return false;
  const delivered = time(input.deliveredAt);
  if (delivered === null) return false;
  return delivered <= input.now.getTime() - POST_DELIVERY_PROMPT_AFTER_DAYS * DAY_MS;
}

export function isLoyaltyReminderDue(input: {
  pointsBalance: number;
  lastPaidAt: DateLike;
  lastReminderAt: DateLike;
  now: Date;
}): boolean {
  if (Math.floor(input.pointsBalance) < LOYALTY_REMINDER_MIN_POINTS) return false;
  const lastPaid = time(input.lastPaidAt);
  if (lastPaid === null || lastPaid > input.now.getTime() - LOYALTY_REMINDER_AFTER_DAYS * DAY_MS) {
    return false;
  }
  const lastReminder = time(input.lastReminderAt);
  return (
    lastReminder === null ||
    lastReminder <= input.now.getTime() - LOYALTY_REMINDER_COOLDOWN_DAYS * DAY_MS
  );
}
