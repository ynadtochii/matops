import type { TenantTx } from "@matops/db";
import type { ClassUse } from "@matops/domain";
import {
  and,
  asc,
  eq,
  exists,
  gte,
  inArray,
  isNotNull,
  isNull,
  lt,
  ne,
  or,
  sql,
} from "@matops/db";
import {
  accessAssignment,
  accessPlan,
  classInstance,
  classParticipation,
  membershipMonth,
} from "@matops/db/schema";
import {
  addDays,
  assignmentAdmits,
  blockingAllowance,
  classAllowance,
  classesUsedText,
  coveringAssignments,
  localDateISO,
  membershipEnded,
  packClassesUsed,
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

export async function packClassCounts(
  db: TenantTx,
  who: Who,
  exceptClassId?: string,
): Promise<Map<string, { used: number; limit: number }>> {
  if (!who.personId) return new Map();
  const rows = await db
    .select({
      id: accessAssignment.id,
      from: accessAssignment.startMonth,
      until: accessAssignment.endMonth,
      limit: accessPlan.packClasses,
    })
    .from(accessAssignment)
    .innerJoin(accessPlan, eq(accessPlan.id, accessAssignment.planId))
    .where(
      and(
        eq(accessAssignment.personId, who.personId),
        isNotNull(accessPlan.packClasses),
        isNotNull(accessAssignment.endMonth),
        or(
          ne(accessAssignment.status, "cancelled"),
          exists(
            db
              .select({ one: sql`1` })
              .from(membershipMonth)
              .where(
                and(
                  eq(membershipMonth.assignmentId, accessAssignment.id),
                  eq(membershipMonth.status, "confirmed"),
                ),
              ),
          ),
        ),
      ),
    )
    .orderBy(asc(accessAssignment.startMonth), asc(accessAssignment.createdAt));
  const packs = rows.flatMap((r) =>
    r.until !== null && r.limit !== null
      ? [{ id: r.id, from: r.from, until: r.until, limit: r.limit }]
      : [],
  );
  if (packs.length === 0) return new Map();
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
  const used = packClassesUsed(packs, uses);
  return new Map(
    packs.map((p) => [p.id, { used: used.get(p.id) ?? 0, limit: p.limit }]),
  );
}

export async function usedUpPacks(
  db: TenantTx,
  who: Who,
  exceptClassId?: string,
): Promise<Set<string>> {
  const counts = await packClassCounts(db, who, exceptClassId);
  return new Set(
    [...counts]
      .filter(([, pack]) => membershipEnded({ pack }))
      .map(([id]) => id),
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
  return new Map(
    rows.map((r) => [r.id, r.packClasses === null ? r.classesPerPeriod : null]),
  );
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
