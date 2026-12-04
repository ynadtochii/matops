import type { TenantTx } from "@matops/db";
import {
  accessAdmits,
  accessReason,
  isActiveMember,
  isStaff,
  packEndedReason,
} from "@matops/domain";

import { classLimitMessage } from "./class-limit";
import { loadMembershipAccess } from "./membership-access";

interface GatedEntity {
  id: string;
  name: string;
  membershipEnforcedAt: Date | null;
}

interface BookingGate {
  locked: boolean;
  provisional: boolean;
  /** What to tell them, or null when nothing is in the way. */
  message: string | null;
}

export async function bookingGate(
  db: TenantTx,
  input: {
    entity: GatedEntity;
    membership: {
      personId: string | null;
      role: string;
      status: string;
      joinedAt: Date;
      memberId: string | null;
    };
    accountUserId: string | null;
    sessionAt?: Date;
    classId?: string;
  },
): Promise<BookingGate> {
  if (!isActiveMember(input.membership)) {
    return {
      locked: true,
      provisional: false,
      message: accessReason("pending-approval", input.entity.name),
    };
  }

  if (!input.entity.membershipEnforcedAt || isStaff(input.membership)) {
    return { locked: false, provisional: false, message: null };
  }
  const seen = await loadMembershipAccess(db, {
    personId: input.membership.personId ?? undefined,
    accountUserId: input.accountUserId,
    entityId: input.entity.id,
    membership: { status: input.membership.status },
    now: new Date(),
    sessionAt: input.sessionAt,
    classId: input.classId,
  });
  const verdict = accessAdmits(seen.now) ? seen.atSession : seen.now;
  const overLimit =
    input.classId && accessAdmits(verdict)
      ? await classLimitMessage(db, {
          entityId: input.entity.id,
          who: {
            personId: input.membership.personId,
            accountUserId: input.accountUserId,
          },
          assignments: seen.sessionAssignments,
          sessionAt: input.sessionAt ?? new Date(),
          classId: input.classId,
        })
      : null;
  if (overLimit) {
    return { locked: true, provisional: false, message: overLimit };
  }
  return accessAdmits(verdict)
    ? {
        locked: false,
        provisional: verdict === "provisional",
        message:
          verdict === "provisional"
            ? accessReason(verdict, input.entity.name)
            : null,
      }
    : {
        locked: true,
        provisional: false,
        message:
          verdict === "not-covered" && seen.keepUntilReason
            ? seen.keepUntilReason
            : verdict === "not-covered" && seen.packEnded
              ? packEndedReason(seen.packEnded.endMonth, seen.packEnded.today)
              : accessReason(verdict, input.entity.name),
      };
}
