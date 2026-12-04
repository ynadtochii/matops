import { addDays, formatDay } from "./membership-period";

export const PLAN_KINDS = ["period", "pack"] as const;
export type PlanKind = (typeof PLAN_KINDS)[number];
export const MAX_PACK_WEEKS = 52;

export function packEndsOn(start: string, weeks: number): string {
  return addDays(start, 7 * weeks);
}

export function packLabel(classes: number, weeks: number): string {
  return `${classes} ${classes === 1 ? "class" : "classes"}, valid ${weeks} ${weeks === 1 ? "week" : "weeks"}`;
}

export function packEndedReason(endMonth: string): string {
  return `Your class pack is valid until ${formatDay(addDays(endMonth, -1))}. Choose a new plan to book classes after that.`;
}
