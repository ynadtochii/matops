import type { TenantTx } from "@matops/db";
import type { ClassUse } from "@matops/domain";
import { and, eq, gte, inArray, isNull, lt, or, sql } from "@matops/db";
import {
  accessPlan,
  classInstance,
  classParticipation,
} from "@matops/db/schema";
import {
  addDays,
  assignmentAdmits,
  blockingAllowance,
  classAllowance,
  classesUsedBetween,
  classesUsedText,
  coveringAssignments,
  localDateISO,
  membershipEnded,
} from "@matops/domain";

import type { HeldAssignment } from "./membership-access";
import { membershipCalendar } from "./membership-status";

interface Who {
  personId: string | null;
  accountUserId: string | null;
}

export async function loadClassUses(
  db: TenantTx,
  who: Who,
  from: string,
  until: string,
): Promise<ClassUse[]> {
  if (!who.personId && !who.accountUserId) return [];
  const { timeZone } = await membershipCalendar(db);
  const rows = await db
    .select({
      classId: classParticipation.classId,
      startsAt: classInstance.startsAt,
      classStatus: classInstance.status,
      bookingStatus: classParticipation.bookingStatus,
      attendanceStatus: classParticipation.attendanceStatus,
    })
    .from(classParticipation)
    .innerJoin(classInstance, eq(classInstance.id, classParticipation.classId))
    .where(
      and(
        or(
          who.personId
            ? eq(classParticipation.personId, who.personId)
            : undefined,
          and(
            isNull(classParticipation.personId),
            who.accountUserId
              ? eq(classParticipation.studentId, who.accountUserId)
              : sql`false`,
          ),
        ),
        isNull(classInstance.deletedAt),
        // A local day can start up to 14 hours either side of UTC midnight.
        gte(classInstance.startsAt, new Date(`${addDays(from, -1)}T00:00:00Z`)),
        lt(classInstance.startsAt, new Date(`${addDays(until, 1)}T00:00:00Z`)),
      ),
    );
  return rows.map((r) => ({
    classId: r.classId,
    day: localDateISO(r.startsAt, timeZone),
    bookingStatus: r.bookingStatus,
    attendanceStatus: r.attendanceStatus,
    classCancelled: r.classStatus === "cancelled",
  }));
}

export async function usedUpPacks(
  db: TenantTx,
  who: Who,
  packs: { id: string; limit: number; from: string; until: string }[],
  exceptClassId?: string,
): Promise<Set<string>> {
  if (packs.length === 0) return new Set();
  const uses = (
    await loadClassUses(
      db,
      who,
      packs.reduce(
        (min, p) => (p.from < min ? p.from : min),
        packs[0]?.from ?? "",
      ),
      packs.reduce((max, p) => (p.until > max ? p.until : max), ""),
    )
  ).filter((u) => u.classId !== exceptClassId);
  return new Set(
    packs
      .filter((p) =>
        membershipEnded({
          pack: {
            used: classesUsedBetween(uses, p.from, p.until),
            limit: p.limit,
          },
        }),
      )
      .map((p) => p.id),
  );
}

export async function planClassLimits(
  db: TenantTx,
  planIds: string[],
): Promise<Map<string, number | null>> {
  if (planIds.length === 0) return new Map();
  const rows = await db
    .select({
      id: accessPlan.id,
      classesPerPeriod: accessPlan.classesPerPeriod,
      packClasses: accessPlan.packClasses,
    })
    .from(accessPlan)
    .where(inArray(accessPlan.id, [...new Set(planIds)]));
  return new Map(rows.map((r) => [r.id, r.packClasses ?? r.classesPerPeriod]));
}

export async function classLimitMessage(
  db: TenantTx,
  input: {
    entityId: string;
    who: Who;
    assignments: HeldAssignment[];
    sessionAt: Date;
    classId: string;
  },
): Promise<string | null> {
  const admitting = coveringAssignments({
    entityId: input.entityId,
    assignments: input.assignments,
  }).filter((a) => assignmentAdmits(a, input.sessionAt));
  if (admitting.length === 0) return null;
  const limits = await planClassLimits(
    db,
    admitting.map((a) => a.planId),
  );
  if (admitting.some((a) => (limits.get(a.planId) ?? null) === null)) {
    return null;
  }
  const uses = await loadClassUses(
    db,
    input.who,
    admitting.reduce(
      (min, a) => (a.periodStart < min ? a.periodStart : min),
      admitting[0]?.periodStart ?? "",
    ),
    admitting.reduce(
      (max, a) => (a.periodEnd > max ? a.periodEnd : max),
      admitting[0]?.periodEnd ?? "",
    ),
  );
  const allowances = admitting.map((a) =>
    classAllowance({
      limit: limits.get(a.planId) ?? null,
      from: a.periodStart,
      until: a.periodEnd,
      uses,
      classId: input.classId,
    }),
  );
  const blocked = blockingAllowance(allowances);
  if (blocked?.limit == null) return null;
  return classesUsedText({ used: blocked.used, limit: blocked.limit });
}
