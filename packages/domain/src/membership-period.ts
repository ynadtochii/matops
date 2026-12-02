import type { AssignmentStatus } from "./access-plan";
import { appliesInMonth } from "./access-plan";

export type PeriodKey = string;

export const PERIOD_MODES = ["rolling", "monthly"] as const;
export type PeriodMode = (typeof PERIOD_MODES)[number];
export const DEFAULT_PERIOD_MODE: PeriodMode = "rolling";
export const MIN_PERIOD_WEEKS = 1;
export const MAX_PERIOD_WEEKS = 8;
export const DEFAULT_PERIOD_WEEKS = 4;

export function periodStartFor(day: string, mode: PeriodMode): PeriodKey {
  return mode === "monthly" ? `${day.slice(0, 7)}-01` : day;
}

export interface AnchorChange {
  from: string;
  anchor: string;
}

// After a payment date change, the period that began on `periodAnchorFrom`
// ends on `periodAnchor`, and later periods count from `periodAnchor`.
// `earlierAnchors` keeps the changes before the latest one, oldest first, so
// older periods keep their dates (ADR 166).
export interface PeriodSchedule {
  startMonth: string;
  endMonth: string | null;
  periodAnchor: string | null;
  periodAnchorFrom: string | null;
  earlierAnchors?: readonly AnchorChange[];
  periodWeeks?: number | null;
}

function parts(date: string): [number, number, number] {
  const [y, m, d] = date.split("-").map(Number);
  return [y ?? 0, m ?? 1, d ?? 1];
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function iso(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = parts(date);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

// Every start counts from the anchor, not the previous period, so the 31st
// comes back after February instead of drifting to the 28th.
export function periodStart(anchor: string, index: number): PeriodKey {
  const [y, m, d] = parts(anchor);
  const total = y * 12 + (m - 1) + index;
  const year = Math.floor(total / 12);
  const month = (total % 12) + 1;
  return iso(year, month, Math.min(d, daysInMonth(year, month)));
}

function daysBetween(from: string, to: string): number {
  const [fy, fm, fd] = parts(from);
  const [ty, tm, td] = parts(to);
  return Math.round(
    (Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000,
  );
}

function anchorIndex(date: string, anchor: string): number {
  const [y, m] = parts(date);
  const [ay, am] = parts(anchor);
  const guess = (y - ay) * 12 + (m - am);
  return periodStart(anchor, guess) <= date ? guess : guess - 1;
}

function latestFirst(s: PeriodSchedule): AnchorChange[] {
  const changes = [...(s.earlierAnchors ?? [])];
  if (s.periodAnchor !== null && s.periodAnchorFrom !== null) {
    changes.push({ from: s.periodAnchorFrom, anchor: s.periodAnchor });
  }
  return changes.reverse();
}

function stepFrom(
  anchor: string,
  date: string,
  s: PeriodSchedule,
  plus: number,
): PeriodKey {
  const days = s.periodWeeks ? 7 * s.periodWeeks : null;
  if (days === null)
    return periodStart(anchor, anchorIndex(date, anchor) + plus);
  const index = Math.floor(daysBetween(anchor, date) / days) + plus;
  return addDays(anchor, index * days);
}

export function periodOf(date: string, s: PeriodSchedule): PeriodKey {
  for (const change of latestFirst(s)) {
    if (date >= change.anchor) return stepFrom(change.anchor, date, s, 0);
    if (date >= change.from) return change.from;
  }
  return stepFrom(s.startMonth, date, s, 0);
}

export function nextPeriod(start: PeriodKey, s: PeriodSchedule): PeriodKey {
  for (const change of latestFirst(s)) {
    if (start >= change.anchor) return stepFrom(change.anchor, start, s, 1);
    if (start >= change.from) return change.anchor;
  }
  return stepFrom(s.startMonth, start, s, 1);
}

/**
 * The anchor columns after one more payment date change. A change in the same
 * period as the latest one replaces it; a later one keeps the latest in
 * `earlierAnchors`. Null when the change starts inside an older period.
 */
export function withAnchorChange(
  s: PeriodSchedule,
  change: AnchorChange,
): {
  periodAnchor: string;
  periodAnchorFrom: string;
  earlierAnchors: AnchorChange[];
} | null {
  const earlier = [...(s.earlierAnchors ?? [])];
  if (
    s.periodAnchor !== null &&
    s.periodAnchorFrom !== null &&
    change.from !== s.periodAnchorFrom
  ) {
    if (change.from < s.periodAnchor) return null;
    earlier.push({ from: s.periodAnchorFrom, anchor: s.periodAnchor });
  }
  if (change.anchor <= change.from || change.from < s.startMonth) return null;
  return {
    periodAnchor: change.anchor,
    periodAnchorFrom: change.from,
    earlierAnchors: earlier,
  };
}

export function isPeriodStart(date: string, s: PeriodSchedule): boolean {
  return periodOf(date, s) === date;
}

export function periodsFrom(
  first: PeriodKey,
  s: PeriodSchedule,
  count: number,
): PeriodKey[] {
  const periods: PeriodKey[] = [];
  let start = first;
  for (let i = 0; i < count; i += 1) {
    periods.push(start);
    start = nextPeriod(start, s);
  }
  return periods;
}

export function periodBoundary(start: PeriodKey, s: PeriodSchedule): string {
  const next = nextPeriod(start, s);
  return s.endMonth !== null && s.endMonth < next ? s.endMonth : next;
}

export function periodLastDay(start: PeriodKey, s: PeriodSchedule): string {
  return addDays(periodBoundary(start, s), -1);
}

export function currentPeriod(
  today: string,
  s: PeriodSchedule,
): PeriodKey | null {
  return appliesInMonth(s, today) ? periodOf(today, s) : null;
}

export function runningOn<T extends PeriodSchedule>(
  day: string,
  rows: readonly T[],
): (T & { month: PeriodKey })[] {
  return rows.flatMap((row) => {
    const month = currentPeriod(day, row);
    return month ? [{ ...row, month }] : [];
  });
}

export function paymentDay(s: PeriodSchedule): string {
  return s.periodAnchor ?? s.startMonth;
}

export function isJoinPeriod(
  month: PeriodKey,
  held: { startMonth: string; startsOn: string | null },
): boolean {
  return (
    month === held.startMonth &&
    held.startsOn !== null &&
    held.startsOn >= held.startMonth
  );
}

export function earliestKey(keys: readonly string[], fallback: string): string {
  return keys.reduce((min, key) => (key < min ? key : min), fallback);
}

const DAY = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
});
const DAY_YEAR = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
  year: "numeric",
});

function noon(date: string): Date {
  return new Date(`${date}T12:00:00Z`);
}

export function formatDay(date: string): string {
  return DAY_YEAR.format(noon(date));
}

export function formatPeriod(start: PeriodKey, lastDay: string): string {
  const sameYear = start.slice(0, 4) === lastDay.slice(0, 4);
  const from = (sameYear ? DAY : DAY_YEAR).format(noon(start));
  return `${from} to ${DAY_YEAR.format(noon(lastDay))}`;
}

export function periodLabel(start: PeriodKey, s: PeriodSchedule): string {
  return formatPeriod(start, periodLastDay(start, s));
}

export function paymentDayLabel(anchor: string): string {
  const day = parts(anchor)[2];
  const suffix =
    day % 10 === 1 && day !== 11
      ? "st"
      : day % 10 === 2 && day !== 12
        ? "nd"
        : day % 10 === 3 && day !== 13
          ? "rd"
          : "th";
  const label = `the ${day}${suffix}`;
  return day >= 29 ? `${label}, or the last day of shorter months` : label;
}

export function everyLabel(weeks: number): string {
  return weeks === 1 ? "every week" : `every ${weeks} weeks`;
}

export function paysLabel(dayLabel: string, weeks?: number | null): string {
  return weeks ? everyLabel(weeks) : `on ${dayLabel} of each month`;
}

export function periodNoun(weeks?: number | null): string {
  return weeks ? "period" : "month";
}

export function perPeriodLabel(weeks?: number | null): string {
  if (!weeks) return "a month";
  return weeks === 1 ? "a week" : `per ${weeks} weeks`;
}

export function periodsLabel(count: number, weeks?: number | null): string {
  if (!weeks) return count === 1 ? "1 month" : `${count} months`;
  const total = count * weeks;
  return `${count} ${count === 1 ? "period" : "periods"} (${total} ${total === 1 ? "week" : "weeks"})`;
}

export function paymentsPerYear(weeks: number): number {
  return Math.floor(52 / weeks);
}

export type PaymentDateProblem =
  | "not_after_today"
  | "inactive"
  | "ended"
  | "paid_ahead"
  | "change_pending"
  | "payment_declined";

export function paymentDateProblem(input: {
  nextPaymentOn: string;
  today: string;
  status: AssignmentStatus;
  endMonth: string | null;
  currentStart: PeriodKey | null;
  takenAfterCurrent: readonly PeriodKey[];
  changePending: boolean;
  declined: boolean;
}): PaymentDateProblem | null {
  if (input.status !== "active") return "inactive";
  if (input.endMonth !== null || input.currentStart === null) return "ended";
  if (input.changePending) return "change_pending";
  if (input.declined) return "payment_declined";
  if (input.nextPaymentOn <= input.today) return "not_after_today";
  if (input.takenAfterCurrent.length > 0) return "paid_ahead";
  return null;
}
