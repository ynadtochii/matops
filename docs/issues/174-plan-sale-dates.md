# 174: Plan sale dates

**Status:** accepted, 2026-12-04. API and web built; suites not run here. Builds on ADR 159 (students choose a plan, staff only plans). Epic: issue #53, ticket #55.

## Problem

An owner sells some plans only for a time, for example a winter offer. Today a plan is offered to students until the owner archives it by hand, and it cannot be prepared before its first day.

## Decision

1. **Two optional days on a plan.** `access_plan.on_sale_from` and `on_sale_until` (date, nullable). Empty means no limit. Both days are included. They are days in the academy time zone (`membership_policy.calendar_time_zone`).
2. **One pure rule.** `saleState(sale, today)` in `packages/domain/src/student-membership.ts` returns `upcoming`, `on` or `ended`. `choosablePlans` offers a plan only while it is `on`. `loadChoosablePlans` passes today in the academy time zone.
3. **The student cannot choose a plan off sale.** `studentPlan.choose` looks the plan up in `loadChoosablePlans`, so a plan off sale is refused with "That plan is not on offer today. Pick another one."
4. **Owner only.** `accessPlan.setSaleDates` (owner procedure) sets or clears both days at once. The validator and the check `access_plan_sale_dates` refuse a first day after the last day. Managers see the days as text.
5. **Plans shows the state.** `accessPlan.list` returns `onSaleFrom`, `onSaleUntil` and `sale`. A plan card shows "Starts on 1 Jan 2027" before the sale and "Sale ended" after it. Nothing is archived on its own; the owner still archives by hand.
6. **Staff are not limited.** `accessPlan.assign` does not read the sale days, the same as a staff only plan.

## Data

Migration `0030_plan_sale_dates`, structure only: `access_plan.on_sale_from`, `on_sale_until` and `members_keep_until` (all date, nullable) and the check `access_plan_sale_dates` (`on_sale_from <= on_sale_until` when both are set). `members_keep_until` is added now so the epic needs one migration; ticket #56 uses it. No backfill.

## Not done

- Members keep it until (ticket #56).
- Archiving a plan on its own after the sale ends.

## Addendum, 2026-12-04: members keep it until

ADR 175 builds the "Members keep it until" line above. `members_keep_until` is now used.
