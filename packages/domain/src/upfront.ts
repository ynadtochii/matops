import type { AssignmentStatus } from "./access-plan";
import type { MonthKey } from "./membership-month";
import type { PeriodMode, PeriodSchedule } from "./membership-period";
import {
  nextPeriod,
  periodOf,
  periodsLabel,
  periodStart,
  periodStartFor,
  perPeriodLabel,
} from "./membership-period";
import { formatMoney } from "./payments";

export const MAX_UPFRONT_MONTHS = 12;
export const MIN_DISCOUNT_FROM_MONTHS = 2;
export const MAX_DISCOUNT_PERCENT = 90;
export const RECORD_BACKDATE_MONTHS = 3;

export interface UpfrontRule {
  fromMonths: number;
  percent: number | null;
  monthMinor: number | null;
}

export interface UpfrontTotal {
  months: number;
  fullMinor: number;
  totalMinor: number;
  savingMinor: number;
}

function discounted(monthlyMinor: number, rule: UpfrontRule, months: number) {
  if (rule.percent !== null) {
    return Math.round((monthlyMinor * months * (100 - rule.percent)) / 100);
  }
  if (rule.monthMinor !== null) return rule.monthMinor * months;
  return monthlyMinor * months;
}

export function upfrontTotal(
  monthlyMinor: number,
  rule: UpfrontRule | null,
  months: number,
): UpfrontTotal {
  const fullMinor = monthlyMinor * months;
  const totalMinor =
    rule && months >= rule.fromMonths
      ? Math.min(fullMinor, discounted(monthlyMinor, rule, months))
      : fullMinor;
  return { months, fullMinor, totalMinor, savingMinor: fullMinor - totalMinor };
}

export function upfrontHint(
  monthlyMinor: number,
  rule: UpfrontRule | null,
  months: number,
): UpfrontRule | null {
  if (!rule || months >= rule.fromMonths) return null;
  const at = upfrontTotal(monthlyMinor, rule, rule.fromMonths);
  return at.savingMinor > 0 ? rule : null;
}

export function splitTotal(totalMinor: number, months: number): number[] {
  const share = Math.floor(totalMinor / months);
  const rest = totalMinor - share * months;
  return Array.from({ length: months }, (_, i) =>
    i === 0 ? share + rest : share,
  );
}

export function upfrontStart(
  currentMonth: MonthKey,
  taken: ReadonlySet<MonthKey>,
  schedule: PeriodSchedule,
): MonthKey {
  let month = currentMonth;
  while (taken.has(month)) month = nextPeriod(month, schedule);
  return month;
}

export function paidUntil(
  currentMonth: MonthKey,
  paid: ReadonlySet<MonthKey>,
  schedule: PeriodSchedule,
): MonthKey | null {
  if (!paid.has(currentMonth)) return null;
  let last = currentMonth;
  while (paid.has(nextPeriod(last, schedule))) {
    last = nextPeriod(last, schedule);
  }
  return last;
}

export function lowestPeriods(
  planMinimum: number,
  hasPaidPeriod: boolean,
): number {
  return hasPaidPeriod ? 1 : planMinimum;
}

export function minimumPeriodsLabel(
  planMinimum: number,
  weeks?: number | null,
): string | null {
  return planMinimum > 1 ? `Minimum ${periodsLabel(planMinimum, weeks)}` : null;
}

export function joiningFeeDue(
  planJoiningFeeMinor: number | null | undefined,
  hasPriorConfirmedMembership: boolean,
  waived = false,
): number {
  if (
    !planJoiningFeeMinor ||
    planJoiningFeeMinor <= 0 ||
    hasPriorConfirmedMembership ||
    waived
  ) {
    return 0;
  }
  return planJoiningFeeMinor;
}

export interface PaymentBreakdown extends UpfrontTotal {
  periodsTotalMinor: number;
  joiningFeeMinor: number;
}

export function paymentBreakdown(
  monthlyMinor: number,
  rule: UpfrontRule | null,
  months: number,
  joiningFeeMinor: number,
): PaymentBreakdown {
  const periods = upfrontTotal(monthlyMinor, rule, months);
  const fee = Math.max(0, joiningFeeMinor);
  return {
    months: periods.months,
    fullMinor: periods.fullMinor,
    periodsTotalMinor: periods.totalMinor,
    savingMinor: periods.savingMinor,
    joiningFeeMinor: fee,
    totalMinor: periods.totalMinor + fee,
  };
}

export function joiningFeeLabel(
  feeMinor: number | null | undefined,
  currency: string,
): string | null {
  return feeMinor && feeMinor > 0
    ? `+ ${formatMoney(feeMinor, currency)} one-time joining fee`
    : null;
}

export type DiscountProblem =
  "from_range" | "pick_one" | "percent_range" | "month_amount" | "no_saving";

export function discountProblem(
  rule: UpfrontRule,
  monthlyMinor: number | null,
): DiscountProblem | null {
  if (
    !Number.isInteger(rule.fromMonths) ||
    rule.fromMonths < MIN_DISCOUNT_FROM_MONTHS ||
    rule.fromMonths > MAX_UPFRONT_MONTHS
  ) {
    return "from_range";
  }
  if ((rule.percent === null) === (rule.monthMinor === null)) return "pick_one";
  if (
    rule.percent !== null &&
    (!Number.isInteger(rule.percent) ||
      rule.percent < 1 ||
      rule.percent > MAX_DISCOUNT_PERCENT)
  ) {
    return "percent_range";
  }
  if (
    rule.monthMinor !== null &&
    (!Number.isInteger(rule.monthMinor) || rule.monthMinor <= 0)
  ) {
    return "month_amount";
  }
  if (
    rule.monthMinor !== null &&
    monthlyMinor !== null &&
    rule.monthMinor >= monthlyMinor
  ) {
    return "no_saving";
  }
  return null;
}

export function upfrontRuleLabel(
  rule: UpfrontRule,
  currency: string,
  weeks?: number | null,
): string {
  const off =
    rule.percent !== null
      ? `${rule.percent}% off`
      : `${formatMoney(rule.monthMinor ?? 0, currency)} ${perPeriodLabel(weeks)}`;
  return `From ${periodsLabel(rule.fromMonths, weeks)}: ${off}`;
}

export type PaidOnProblem = "after_today" | "too_early";

export function paidOnProblem(
  paidOn: string,
  today: string,
): PaidOnProblem | null {
  if (paidOn > today) return "after_today";
  if (paidOn < periodStart(today, -RECORD_BACKDATE_MONTHS)) return "too_early";
  return null;
}

export type RecordStartProblem =
  | PaidOnProblem
  | "inactive"
  | "ended"
  | "before_change"
  | "confirmed_before"
  | "paid_ahead"
  | "payment_declined"
  | "pack_paid";

export type RecordStart =
  | { problem: RecordStartProblem }
  | { problem: null; first: MonthKey; move: "none" | "anchor" | "start" };

/**
 * Where months recorded with a paid-on day start (ADR 166). `taken` holds every
 * period key of the membership that is paid or claimed. "anchor" moves the
 * payment day to `first`; "start" moves the membership's start to `first`.
 * Calendar months (ADR 167) never move the payment day.
 */
export function recordStart(input: {
  paidOn: string;
  today: string;
  mode: PeriodMode;
  schedule: PeriodSchedule;
  status: AssignmentStatus;
  taken: ReadonlySet<MonthKey>;
  anyConfirmed: boolean;
  declined: boolean;
  pack?: boolean;
}): RecordStart {
  const { paidOn, schedule, taken } = input;
  const dateProblem = paidOnProblem(paidOn, input.today);
  if (dateProblem) return { problem: dateProblem };
  if (input.status !== "active") return { problem: "inactive" };
  if (input.pack) {
    if (taken.size > 0) return { problem: "pack_paid" };
    if (input.declined) return { problem: "payment_declined" };
    return {
      problem: null,
      first: paidOn,
      move: paidOn === schedule.startMonth ? "none" : "start",
    };
  }
  if (schedule.endMonth !== null) return { problem: "ended" };
  if (
    schedule.periodAnchorFrom !== null &&
    paidOn < schedule.periodAnchorFrom
  ) {
    return { problem: "before_change" };
  }
  if (paidOn < schedule.startMonth) {
    if (input.anyConfirmed) return { problem: "confirmed_before" };
    if (input.declined) return { problem: "payment_declined" };
    if (taken.size > 0) return { problem: "paid_ahead" };
    return {
      problem: null,
      first: periodStartFor(paidOn, input.mode),
      move: "start",
    };
  }
  const period = periodOf(paidOn, schedule);
  if (taken.has(period)) {
    return {
      problem: null,
      first: upfrontStart(period, taken, schedule),
      move: "none",
    };
  }
  if (paidOn === period || input.mode === "monthly") {
    return { problem: null, first: period, move: "none" };
  }
  if (input.declined) return { problem: "payment_declined" };
  if ([...taken].some((key) => key > period)) return { problem: "paid_ahead" };
  return { problem: null, first: paidOn, move: "anchor" };
}
