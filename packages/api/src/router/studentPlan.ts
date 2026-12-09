import type { TRPCRouterRecord } from "@trpc/server";
import { TRPCError } from "@trpc/server";

import { eq, inArray, or } from "@matops/db";
import {
  accessAssignment,
  accessAssignmentChange,
  cardPayment,
  membershipAccessHold,
  membershipMonth,
  membershipPurchase,
  paymentReminder,
} from "@matops/db/schema";
import {
  canSwapChosenPlan,
  isStaff,
  localDateISO,
  membershipEnded,
  suspendedMembership,
} from "@matops/domain";
import { ChoosePlanSchema } from "@matops/validators";

import { packClassCounts } from "../class-limit";
import { staffOf } from "../members";
import {
  enabledPaymentMethods,
  membershipCalendar,
  membershipStanding,
} from "../membership-status";
import {
  appendMonthAudit,
  loadAssignment,
  monthEvidence,
  requireCurrentPeriod,
} from "../month-write";
import { hasPriorConfirmedMembership } from "../purchase-write";
import { loadChoosablePlans } from "../student-plans";
import { memberProcedure } from "../trpc";
import { assignOne, lockAssignmentsOf } from "./accessPlan";

export const studentPlanRouter = {
  options: memberProcedure.query(async ({ ctx }) => {
    const staff = await staffOf({ academyId: ctx.entity.id, db: ctx.db });
    const calendar = await membershipCalendar(ctx.db);
    const priorConfirmed = ctx.membership.personId
      ? await hasPriorConfirmedMembership(ctx.db, ctx.membership.personId)
      : false;
    return {
      today: localDateISO(new Date(), calendar.timeZone),
      periodWeeks:
        calendar.periodMode === "rolling" ? calendar.periodWeeks : null,
      isNewMember: !priorConfirmed,
      plans: await loadChoosablePlans(ctx.db, ctx.entity.id, {
        joiningFeeApplies: !priorConfirmed,
      }),
      methods: await enabledPaymentMethods(ctx.db),
      staff: staff.flatMap((s) =>
        s.accountUserId ? [{ userId: s.accountUserId, name: s.name }] : [],
      ),
    };
  }),

  choose: memberProcedure
    .input(ChoosePlanSchema)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.entity.membershipEnforcedAt) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "Your gym does not take membership payments here yet.",
        });
      }
      const personId = ctx.membership.personId;
      if (isStaff(ctx.membership) || !personId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only students choose a membership.",
        });
      }
      const priorConfirmed = await hasPriorConfirmedMembership(
        ctx.db,
        personId,
      );
      const plan = (
        await loadChoosablePlans(ctx.db, ctx.entity.id, {
          joiningFeeApplies: !priorConfirmed,
        })
      ).find((p) => p.id === input.planId);
      if (!plan) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "That plan is not on offer today. Pick another one.",
        });
      }

      await lockAssignmentsOf(ctx.db, personId, ctx.organizationId);
      const now = new Date();
      const standing = await membershipStanding(
        ctx.db,
        { personId, accountUserId: ctx.session.user.id },
        now,
      );
      const covering = standing.map((m) => ({
        ...m,
        covers: m.entityIds.includes(ctx.entity.id),
      }));
      if (suspendedMembership(covering)) {
        throw new TRPCError({
          code: "CONFLICT",
          message:
            "Your membership is paused. Ask your gym to restore or change it.",
        });
      }
      const covered = covering.filter((m) => m.status === "active" && m.covers);
      const packs = await packClassCounts(ctx.db, {
        personId,
        accountUserId: ctx.session.user.id,
      });
      const today = localDateISO(
        now,
        (await membershipCalendar(ctx.db)).timeZone,
      );
      const isEnded = (m: (typeof covered)[number]) =>
        membershipEnded({
          pack: packs.get(m.assignmentId) ?? null,
          keep: {
            until: m.membersKeepUntil,
            startsOn: m.startsOn,
            day: today,
            periodPaid: m.paymentStatus !== "unpaid",
          },
        });
      const ended = covered.filter(isEnded).map((m) => m.assignmentId);
      const current = covered.filter((m) => !isEnded(m));
      const same = current.find((m) => m.planId === plan.id);
      if (same) return { assignmentId: same.assignmentId, created: false };

      const ids = current.map((m) => m.assignmentId);
      const referenced = new Set<string>();
      if (ids.length) {
        const holds = await ctx.db
          .select({ id: membershipAccessHold.assignmentId })
          .from(membershipAccessHold)
          .where(inArray(membershipAccessHold.assignmentId, ids));
        const changes = await ctx.db
          .select({
            source: accessAssignmentChange.sourceAssignmentId,
            target: accessAssignmentChange.targetAssignmentId,
          })
          .from(accessAssignmentChange)
          .where(
            or(
              inArray(accessAssignmentChange.sourceAssignmentId, ids),
              inArray(accessAssignmentChange.targetAssignmentId, ids),
            ),
          );
        const payments = await ctx.db
          .select({ id: cardPayment.assignmentId })
          .from(cardPayment)
          .where(inArray(cardPayment.assignmentId, ids));
        const purchases = await ctx.db
          .select({ id: membershipPurchase.assignmentId })
          .from(membershipPurchase)
          .where(inArray(membershipPurchase.assignmentId, ids));
        for (const row of [...holds, ...payments, ...purchases]) {
          if (row.id) referenced.add(row.id);
        }
        for (const row of changes) {
          referenced.add(row.source);
          referenced.add(row.target);
        }
      }
      for (const m of current) {
        const swappable = canSwapChosenPlan({
          chosenBySelf: m.chosenBySelf,
          firstMonth: m.firstMonth,
          paymentStatus: m.paymentStatus as
            "unpaid" | "reported" | "confirmed" | "rejected",
          referenced: referenced.has(m.assignmentId),
        });
        if (!swappable) {
          throw new TRPCError({
            code: "CONFLICT",
            message:
              "You already have a membership. Ask your gym to change it.",
          });
        }
      }
      if (ended.length) {
        await ctx.db
          .update(accessAssignment)
          .set({ status: "cancelled" })
          .where(inArray(accessAssignment.id, ended));
      }
      for (const m of current) {
        await ctx.db
          .delete(paymentReminder)
          .where(eq(paymentReminder.assignmentId, m.assignmentId));
        await ctx.db
          .delete(membershipMonth)
          .where(eq(membershipMonth.assignmentId, m.assignmentId));
        await ctx.db
          .delete(accessAssignment)
          .where(eq(accessAssignment.id, m.assignmentId));
      }

      const done = await assignOne(ctx, {
        userId: ctx.session.user.id,
        planId: plan.id,
        assigningEntityId: ctx.entity.id,
        restore: false,
      });
      const assignment = await loadAssignment(ctx.db, done.id);
      const calendar = await membershipCalendar(ctx.db);
      const month = requireCurrentPeriod(assignment, calendar.timeZone, now);
      const evidence = await monthEvidence(ctx.db, assignment, month);
      const firstMonth = { ...evidence, deadline: now };
      const [written] = await ctx.db
        .insert(membershipMonth)
        .values({
          organizationId: ctx.organizationId,
          assignmentId: done.id,
          month,
          status: "unpaid",
          version: 1,
          priceMinor: firstMonth.priceMinor,
          currency: firstMonth.currency,
          deadline: firstMonth.deadline,
          calendarTimeZone: firstMonth.calendarTimeZone,
        })
        .onConflictDoNothing({
          target: [membershipMonth.assignmentId, membershipMonth.month],
        })
        .returning({ id: membershipMonth.id });
      if (written) {
        await appendMonthAudit(ctx.db, {
          organizationId: ctx.organizationId,
          assignmentId: done.id,
          month,
          event: "chosen",
          beforeStatus: null,
          afterStatus: "unpaid",
          evidence: firstMonth,
          actorId: ctx.session.user.id,
        });
      }
      return { assignmentId: done.id, created: true };
    }),
} satisfies TRPCRouterRecord;
