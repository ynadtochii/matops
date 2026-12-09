import type { Money } from "./plan-price";
import { addLocalDays } from "./local-date";
import { formatDay } from "./membership-period";
import { formatMoney } from "./payments";

export type PaymentReminderKind = "expires_soon" | "expired";

/** Days before expiration when the "expires soon" email fires. */
export const PAYMENT_REMINDER_LEAD_DAYS = 3;

/** Academy-local hour (0–23) when the daily reminder sweep runs (09:00–09:59). */
export const PAYMENT_REMINDER_LOCAL_HOUR = 9;

export interface PaymentReminderCandidate {
  paid: boolean;
  claimed: boolean;
  paymentRequired: boolean;
  validUntil: string | null;
  deadlineOn: string;
}

export interface PaymentReminderMatch {
  kind: PaymentReminderKind;
  targetDate: string;
}

export interface PaymentReminderEmailInput {
  kind: PaymentReminderKind;
  academyName: string;
  planName: string;
  targetDate: string;
  amount: Money | null;
  payUrl?: string;
}

export interface PaymentReminderEmailDraft {
  subject: string;
  heading: string;
  paragraphs: string[];
  cta?: { label: string; url: string };
  footer: string;
}

/**
 * Decide whether a membership row should receive a payment reminder today.
 *
 * Business rules:
 * - Free plans and already-claimed payments never receive reminders.
 * - `expires_soon`: fires exactly 3 days before the paid period ends
 *   (`validUntil`) or 3 days before an unpaid period's deadline (`deadlineOn`).
 * - `expired`: fires on the same local day the unpaid deadline ends
 *   (`deadlineOn === today`).
 */
export function duePaymentReminder(
  candidate: PaymentReminderCandidate,
  today: string,
  leadDays = PAYMENT_REMINDER_LEAD_DAYS,
): PaymentReminderMatch | null {
  if (!candidate.paymentRequired || candidate.claimed) return null;
  const soonDay = addLocalDays(today, leadDays);
  if (candidate.paid) {
    if (candidate.validUntil !== null && candidate.validUntil === soonDay) {
      return { kind: "expires_soon", targetDate: candidate.validUntil };
    }
    return null;
  }
  if (candidate.deadlineOn === today) {
    return { kind: "expired", targetDate: candidate.deadlineOn };
  }
  if (candidate.deadlineOn === soonDay) {
    return { kind: "expires_soon", targetDate: candidate.deadlineOn };
  }
  return null;
}

/** Local clock hour (0–23) of `instant` in an IANA time zone. */
export function localHour(instant: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(instant);
  const value = Number(parts.find((p) => p.type === "hour")?.value);
  return value === 24 ? 0 : value;
}

/** True while the academy's local clock is inside the target hour (default 09:00–09:59). */
export function isPaymentReminderHour(
  instant: Date,
  timeZone: string,
  targetHour = PAYMENT_REMINDER_LOCAL_HOUR,
): boolean {
  return localHour(instant, timeZone) === targetHour;
}

export function buildPaymentReminderEmail(
  input: PaymentReminderEmailInput,
): PaymentReminderEmailDraft {
  const dateLabel = formatDay(input.targetDate);
  const amountSuffix = input.amount
    ? ` Amount due: ${formatMoney(input.amount.priceMinor, input.amount.currency)}.`
    : "";
  const footer = `You received this because you have an active membership at ${input.academyName}.`;

  if (input.kind === "expires_soon") {
    return {
      subject: `Your ${input.academyName} membership expires soon`,
      heading: `Membership expires on ${dateLabel}`,
      paragraphs: [
        `Your ${input.planName} membership at ${input.academyName} ends on ${dateLabel}.${amountSuffix}`,
        "Pay before then to keep booking classes without interruption.",
      ],
      ...(input.payUrl
        ? { cta: { label: "View membership", url: input.payUrl } }
        : {}),
      footer,
    };
  }

  return {
    subject: `Your ${input.academyName} membership ends today`,
    heading: "Membership payment due today",
    paragraphs: [
      `Your ${input.planName} membership at ${input.academyName} ends today (${dateLabel}).${amountSuffix}`,
      "Complete your payment to keep booking classes.",
    ],
    ...(input.payUrl ? { cta: { label: "Pay now", url: input.payUrl } } : {}),
    footer,
  };
}
