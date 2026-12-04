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

export const PACK_USED_UP =
  "Your pack is used up. Ask your gym about a new plan.";

export function packEndedReason(endMonth: string, today: string): string {
  const lastDay = formatDay(addDays(endMonth, -1));
  return endMonth <= today
    ? `Your pack has ended. It was valid until ${lastDay}. Choose a new plan to book classes.`
    : `Your class pack is valid until ${lastDay}. Choose a new plan to book classes after that.`;
}

export function packClassesLeftText(a: {
  used: number;
  limit: number;
}): string {
  return `${Math.max(0, a.limit - a.used)} of ${a.limit} ${a.limit === 1 ? "class" : "classes"} left`;
}
