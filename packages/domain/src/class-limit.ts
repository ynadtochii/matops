import { periodNoun } from "./membership-period";

export const MAX_CLASSES_PER_PERIOD = 999;

export interface ClassUse {
  classId: string;
  day: string;
  bookingStatus: "booked" | "cancelled" | "none";
  attendanceStatus: "unmarked" | "present" | "absent";
  classCancelled: boolean;
}

export interface ClassAllowance {
  limit: number | null;
  used: number;
  left: number | null;
  allowed: boolean;
}

function countedClasses(
  uses: readonly ClassUse[],
  from: string,
  until: string,
): Set<string> {
  return new Set(
    uses
      .filter(
        (u) =>
          u.day >= from &&
          u.day < until &&
          !u.classCancelled &&
          (u.bookingStatus === "booked" || u.attendanceStatus === "present"),
      )
      .map((u) => u.classId),
  );
}

export function classesUsedBetween(
  uses: readonly ClassUse[],
  from: string,
  until: string,
): number {
  return countedClasses(uses, from, until).size;
}

export function packClassesUsed(
  packsInBuyingOrder: readonly {
    id: string;
    from: string;
    until: string;
    limit: number;
  }[],
  uses: readonly ClassUse[],
): Map<string, number> {
  const used = new Map(packsInBuyingOrder.map((p) => [p.id, 0]));
  const dayOf = new Map(uses.map((u) => [u.classId, u.day]));
  const counted = [...countedClasses(uses, "0000-01-01", "9999-12-31")]
    .map((classId) => dayOf.get(classId) ?? "")
    .sort();
  for (const day of counted) {
    const holding = packsInBuyingOrder.filter(
      (p) => day >= p.from && day < p.until,
    );
    const pack =
      holding.find((p) => (used.get(p.id) ?? 0) < p.limit) ?? holding[0];
    if (pack) used.set(pack.id, (used.get(pack.id) ?? 0) + 1);
  }
  return used;
}

export function classAllowance(input: {
  limit: number | null;
  from: string;
  until: string;
  uses: readonly ClassUse[];
  classId?: string;
}): ClassAllowance {
  const counted = countedClasses(input.uses, input.from, input.until);
  const used = counted.size;
  if (input.limit === null) {
    return { limit: null, used, left: null, allowed: true };
  }
  return {
    limit: input.limit,
    used,
    left: Math.max(0, input.limit - used),
    allowed:
      used < input.limit ||
      (input.classId !== undefined && counted.has(input.classId)),
  };
}

export function blockingAllowance(
  allowances: readonly ClassAllowance[],
): ClassAllowance | null {
  if (allowances.some((a) => a.allowed)) return null;
  return allowances[0] ?? null;
}

export function classesUsedText(a: { used: number; limit: number }): string {
  return `${a.used} of ${a.limit} classes used this period.`;
}

export function classLimitLabel(
  limit: number | null,
  weeks?: number | null,
): string {
  if (limit === null) return "No limit";
  return `${limit} ${limit === 1 ? "class" : "classes"} per ${periodNoun(weeks)}`;
}
