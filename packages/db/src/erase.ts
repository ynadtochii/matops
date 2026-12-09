import { and, eq, inArray, ne, or, sql } from "drizzle-orm";

import type { DbExec } from "./client";
import type { TenantTx } from "./tenant";
import {
  accessAssignment,
  accessAssignmentChange,
  attendanceCorrection,
  classInstance,
  classParticipation,
  entityMembership,
  member,
  memberNote,
  memberRank,
  membershipAccessHold,
  membershipMonth,
  membershipPurchase,
  notification,
  notificationRecipient,
  paymentReminder,
  person,
  rankCorrection,
  rankPromotion,
  session,
  storedFile,
  user,
  waiverAcceptance,
} from "./schema";

type EraseExec = DbExec | TenantTx;

type EraseReport = Record<string, number>;

interface EraseResult {
  report: EraseReport;
  objectKeys: string[];
}

interface EraseMemberInput {
  academyId: string;
  memberId: string;
  userId: string;
}

export async function recomputeBookingCounts(
  exec: EraseExec,
  academyId: string,
): Promise<void> {
  await exec
    .update(classInstance)
    .set({ bookingCount: 0 })
    .where(eq(classInstance.academyId, academyId));
  await exec.execute(sql`
    UPDATE "class" c SET booking_count = sub.c FROM (
      SELECT class_id, count(*)::int AS c FROM "class_participation"
      WHERE academy_id = ${academyId}
        AND booking_status = 'booked' AND booking_tier = 'confirmed'
      GROUP BY class_id
    ) sub WHERE c.id = sub.class_id AND c.academy_id = ${academyId}
  `);
}

// No domain table has a foreign key to `member`/`user`, so nothing cascades:
// a table left out of this list survives the erase.
export async function eraseMemberData(
  exec: TenantTx,
  input: EraseMemberInput,
): Promise<EraseResult> {
  const { academyId, memberId, userId } = input;
  const report: EraseReport = {};
  const del = async (
    label: string,
    run: () => Promise<{ rowCount?: number | null }>,
  ) => {
    report[label] = (await run()).rowCount ?? 0;
  };

  const linkedPeople = await exec
    .select({ id: person.id })
    .from(person)
    .where(eq(person.accountUserId, userId));
  const subjectIds = [userId, ...linkedPeople.map((row) => row.id)];
  const notificationRecipientIdentity =
    linkedPeople.length === 0
      ? eq(notificationRecipient.userId, userId)
      : or(
          eq(notificationRecipient.userId, userId),
          inArray(
            notificationRecipient.personId,
            linkedPeople.map((row) => row.id),
          ),
        );

  await del("attendance_correction", () =>
    exec
      .delete(attendanceCorrection)
      .where(
        and(
          eq(attendanceCorrection.academyId, academyId),
          or(
            eq(attendanceCorrection.actorId, userId),
            inArray(attendanceCorrection.subjectId, subjectIds),
          ),
        ),
      ),
  );

  await del("class_participation", () =>
    exec
      .delete(classParticipation)
      .where(
        and(
          eq(classParticipation.academyId, academyId),
          eq(classParticipation.studentId, userId),
        ),
      ),
  );
  await del("rank_promotion", () =>
    exec
      .delete(rankPromotion)
      .where(
        and(
          eq(rankPromotion.academyId, academyId),
          eq(rankPromotion.memberId, memberId),
        ),
      ),
  );
  await del("rank_correction", () =>
    exec
      .delete(rankCorrection)
      .where(
        and(
          eq(rankCorrection.academyId, academyId),
          eq(rankCorrection.memberId, memberId),
        ),
      ),
  );
  await del("member_rank", () =>
    exec
      .delete(memberRank)
      .where(
        and(
          eq(memberRank.academyId, academyId),
          eq(memberRank.memberId, memberId),
        ),
      ),
  );
  await del("member_note", () =>
    exec
      .delete(memberNote)
      .where(
        and(
          eq(memberNote.academyId, academyId),
          eq(memberNote.memberId, memberId),
        ),
      ),
  );
  await del("waiver_acceptance", () =>
    exec
      .delete(waiverAcceptance)
      .where(
        and(
          eq(waiverAcceptance.academyId, academyId),
          eq(waiverAcceptance.memberId, memberId),
        ),
      ),
  );
  await del("notification", () =>
    exec
      .delete(notification)
      .where(
        and(
          eq(notification.academyId, academyId),
          eq(notification.userId, userId),
        ),
      ),
  );
  await del("notification_recipient", () =>
    exec
      .delete(notificationRecipient)
      .where(
        and(
          eq(notificationRecipient.academyId, academyId),
          notificationRecipientIdentity,
        ),
      ),
  );

  // The academy icon stays: it belongs to the academy, not to whoever uploaded it.
  const files = await exec
    .delete(storedFile)
    .where(
      and(
        eq(storedFile.academyId, academyId),
        eq(storedFile.uploadedBy, userId),
        inArray(storedFile.kind, ["avatar", "payment_receipt"]),
      ),
    )
    .returning({ objectKey: storedFile.objectKey });
  report.stored_file = files.length;

  await recomputeBookingCounts(exec, academyId);
  return { report, objectKeys: files.map((file) => file.objectKey) };
}

/**
 * Drop the person's access to ONE entity. Their memberships of sibling entities
 * in the same organization are untouched: erasing someone from the Tuesday mat
 * must not remove them from the Thursday one (ADR 124).
 */
export async function deleteEntityMembership(
  exec: DbExec,
  entityId: string,
  userId: string,
): Promise<void> {
  await exec
    .delete(entityMembership)
    .where(
      and(
        eq(entityMembership.entityId, entityId),
        eq(entityMembership.userId, userId),
      ),
    );
}

/**
 * Drop this person's shared memberships across the whole organization.
 *
 * DELIBERATELY not part of {@link eraseMemberData}, which runs at ONE entity.
 * An assignment is held once for the organization and can cover a mat and a
 * gym at the same time, so erasing someone from the mat must leave it standing
 * (ADR 126). It goes only when their last entity membership has gone, beside
 * `deleteMemberRow`, because at that point there is no branch left for it to
 * cover. Runs on the base connection: the row is organization-scoped and an
 * entity transaction is the wrong scope to reach it from.
 */
export async function deleteOrganizationAssignments(
  exec: DbExec,
  organizationId: string,
  personId: string,
): Promise<number> {
  await exec.delete(membershipAccessHold).where(
    and(
      eq(membershipAccessHold.organizationId, organizationId),
      inArray(
        membershipAccessHold.assignmentId,
        exec
          .select({ id: accessAssignment.id })
          .from(accessAssignment)
          .where(
            and(
              eq(accessAssignment.organizationId, organizationId),
              eq(accessAssignment.personId, personId),
            ),
          ),
      ),
    ),
  );
  // The months hang off the assignment with a foreign key, so they go first or
  // the delete below is refused. `membership_month_audit` deliberately has no
  // such key and is NOT deleted: who marked which month paid outlives the
  // membership it was about.
  await exec.delete(membershipMonth).where(
    and(
      eq(membershipMonth.organizationId, organizationId),
      inArray(
        membershipMonth.assignmentId,
        exec
          .select({ id: accessAssignment.id })
          .from(accessAssignment)
          .where(
            and(
              eq(accessAssignment.organizationId, organizationId),
              eq(accessAssignment.personId, personId),
            ),
          ),
      ),
    ),
  );

  await exec.delete(membershipPurchase).where(
    and(
      eq(membershipPurchase.organizationId, organizationId),
      inArray(
        membershipPurchase.assignmentId,
        exec
          .select({ id: accessAssignment.id })
          .from(accessAssignment)
          .where(
            and(
              eq(accessAssignment.organizationId, organizationId),
              eq(accessAssignment.personId, personId),
            ),
          ),
      ),
    ),
  );

  await exec.delete(paymentReminder).where(
    and(
      eq(paymentReminder.organizationId, organizationId),
      inArray(
        paymentReminder.assignmentId,
        exec
          .select({ id: accessAssignment.id })
          .from(accessAssignment)
          .where(
            and(
              eq(accessAssignment.organizationId, organizationId),
              eq(accessAssignment.personId, personId),
            ),
          ),
      ),
    ),
  );

  // The scheduled plan changes point at two assignments each, so they go
  // first. The record of a change is only meaningful while the memberships it
  // moved between still exist (ADR 129).
  await exec
    .delete(accessAssignmentChange)
    .where(
      and(
        eq(accessAssignmentChange.organizationId, organizationId),
        eq(accessAssignmentChange.personId, personId),
      ),
    );

  const gone = await exec
    .delete(accessAssignment)
    .where(
      and(
        eq(accessAssignment.organizationId, organizationId),
        eq(accessAssignment.personId, personId),
      ),
    )
    .returning({ id: accessAssignment.id });
  return gone.length;
}

export const ERASED_PERSON_NAME = "Erased member";

export async function deleteMemberRow(
  exec: DbExec,
  organizationId: string,
  userId: string,
): Promise<void> {
  const erased = await exec
    .update(person)
    .set({
      accountUserId: null,
      name: ERASED_PERSON_NAME,
      email: null,
      phone: null,
      archivedAt: new Date(),
    })
    .where(
      and(
        eq(person.organizationId, organizationId),
        eq(person.accountUserId, userId),
      ),
    )
    .returning({ id: person.id });
  if (erased.length > 0) {
    await exec.delete(person).where(
      and(
        inArray(
          person.id,
          erased.map((row) => row.id),
        ),
        sql`not exists (select 1 from ${classParticipation} where ${classParticipation.personId} = ${person.id})`,
        sql`not exists (select 1 from ${entityMembership} where ${entityMembership.personId} = ${person.id})`,
        sql`not exists (select 1 from ${accessAssignment} where ${accessAssignment.personId} = ${person.id})`,
        sql`not exists (select 1 from ${accessAssignmentChange} where ${accessAssignmentChange.personId} = ${person.id})`,
        sql`not exists (select 1 from ${membershipAccessHold} where ${membershipAccessHold.personId} = ${person.id})`,
      ),
    );
  }
  await exec
    .delete(member)
    .where(
      and(eq(member.userId, userId), eq(member.organizationId, organizationId)),
    );
  await exec
    .update(session)
    .set({ activeOrganizationId: null })
    .where(
      and(
        eq(session.userId, userId),
        eq(session.activeOrganizationId, organizationId),
      ),
    );
}

/**
 * Does this person still belong to any entity of this organization?
 *
 * Purging someone from one mat must not take away the organization membership
 * that is their way into the other one, so the Better Auth row is only removed
 * once the last entity membership is gone (ADR 124).
 */
export async function hasSiblingEntityMemberships(
  exec: DbExec,
  userId: string,
  organizationId: string,
): Promise<boolean> {
  const rows = await exec
    .select({ id: entityMembership.id })
    .from(entityMembership)
    .where(
      and(
        eq(entityMembership.userId, userId),
        eq(entityMembership.organizationId, organizationId),
      ),
    )
    .limit(1);
  return rows.length > 0;
}

/** Does this person belong to any OTHER gym? Decides whether the account goes. */
export async function hasOtherMemberships(
  exec: DbExec,
  userId: string,
  excludingOrganizationId: string,
): Promise<boolean> {
  const rows = await exec
    .select({ id: member.id })
    .from(member)
    .where(
      and(
        eq(member.userId, userId),
        ne(member.organizationId, excludingOrganizationId),
      ),
    )
    .limit(1);
  return rows.length > 0;
}

export async function deleteUserRow(
  exec: DbExec,
  userId: string,
): Promise<void> {
  await exec.delete(user).where(eq(user.id, userId));
}
