import type { TRPCRouterRecord } from "@trpc/server";
import { TRPCError } from "@trpc/server";

import { and, eq, isNull } from "@matops/db";
import { entity, membershipPolicy } from "@matops/db/schema";
import { DEFAULT_PERIOD_MODE, resolveAcademyTimeZone } from "@matops/domain";
import { MembershipPolicySchema } from "@matops/validators";

import {
  organizationManagerProcedure,
  organizationOwnerProcedure,
} from "../../trpc";

const DEFAULT_MEMBERSHIP_GRACE_DAYS = 7;

export const membershipPolicyProcedures = {
  /**
   * The organization's membership settings, with sane answers before anybody
   * has opened the screen.
   *
   * `calendarTimeZone` is null until the owner picks one, so `effective` is
   * what the deadlines are actually counted in: their choice, else the default
   * branch's own zone, else UTC. `suggested` is what the form offers, which is
   * the same branch zone, so opening the screen and saving changes nothing.
   */
  policy: organizationManagerProcedure.query(async ({ ctx }) => {
    const [row] = await ctx.db
      .select({
        graceDays: membershipPolicy.graceDays,
        calendarTimeZone: membershipPolicy.calendarTimeZone,
        periodMode: membershipPolicy.periodMode,
        periodWeeks: membershipPolicy.periodWeeks,
      })
      .from(membershipPolicy);
    const [home] = await ctx.db
      .select({ timeZone: entity.timeZone })
      .from(entity)
      .where(and(eq(entity.isDefault, true), isNull(entity.deletedAt)))
      .limit(1);

    const suggested = resolveAcademyTimeZone(home?.timeZone);
    return {
      graceDays: row?.graceDays ?? DEFAULT_MEMBERSHIP_GRACE_DAYS,
      calendarTimeZone: row?.calendarTimeZone ?? null,
      periodMode: row?.periodMode ?? DEFAULT_PERIOD_MODE,
      periodWeeks: row?.periodWeeks ?? null,
      suggested,
      effective: row?.calendarTimeZone ?? suggested,
    };
  }),

  /**
   * Save them. Creates the row the first time, so nothing has to seed it.
   *
   * A REPLACE, not a patch: every field is written on every call, which is why
   * one form on the Settings screen carries all of them. Two forms writing this
   * would blank each other's field (ADR 127).
   */
  setPolicy: organizationOwnerProcedure
    .input(MembershipPolicySchema)
    .mutation(async ({ ctx, input }) => {
      const [stored] = await ctx.db
        .select({
          periodMode: membershipPolicy.periodMode,
          periodWeeks: membershipPolicy.periodWeeks,
        })
        .from(membershipPolicy);
      const periodMode =
        input.periodMode ?? stored?.periodMode ?? DEFAULT_PERIOD_MODE;
      const periodWeeks =
        input.periodWeeks !== undefined
          ? input.periodWeeks
          : periodMode === "monthly"
            ? null
            : (stored?.periodWeeks ?? null);
      if (periodMode === "monthly" && periodWeeks !== null) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Calendar months cannot use weeks. Pick rolling periods.",
        });
      }
      const next = {
        graceDays: input.graceDays,
        calendarTimeZone: input.calendarTimeZone ?? null,
        periodMode,
        periodWeeks,
      };
      await ctx.db
        .insert(membershipPolicy)
        .values({ organizationId: ctx.organizationId, ...next })
        .onConflictDoUpdate({
          target: membershipPolicy.organizationId,
          set: next,
        });
      return { ok: true as const };
    }),
} satisfies TRPCRouterRecord;
