# 170: Minimum periods on a plan

**Status:** accepted, 2026-12-04. API, web and app built; suites not run here. Builds on ADR 161 (pay ahead), ADR 166 (record months) and ADR 168 (period length). Epic: issue #43, ticket #44.

## Problem

Some gyms sell a plan only with a first payment of several periods, for example 3 months to start. MatOps lets every first payment cover 1 period.

## Decision

1. **One setting per plan.** `access_plan.min_periods`, a whole number from 1 to 12, default 1. The owner sets it on the plan in Plans (`accessPlan.setMinPeriods`, owner only) or when creating a plan (`minPeriods`, owner only above 1). With 1, nothing changes.
2. **It applies to the first payment only.** The pure rule `lowestPeriods(planMinimum, hasPaidPeriod)` in `packages/domain/src/upfront.ts` returns the plan minimum while the membership has no confirmed period, and 1 after that. A reported claim does not count as paid.
3. **The server checks every way a first payment comes in.** `requireMinimumPeriods` in `packages/api/src/purchase-write.ts` runs in `quotePurchase` (several-period claim, Record months, a confirm with changed months), in the single-period `claimMonth` and in `markMonth` when it marks an unpaid period paid. Below the minimum it answers BAD_REQUEST with "The first payment on this plan covers at least 3 months."
4. **Clients start at the minimum.** `accessPlan.mine` returns `upfront.minMonths`, `accessPlan.forUser` returns `lowestPeriods`, and `studentPlan.options` and `accessPlan.list` return `minPeriods`. The student picker (web and app) starts at the minimum and goes no lower. Record months starts at the minimum while no period is paid. The plan shows "Minimum N months" or "Minimum N periods (W weeks)" when N is above 1.
5. **Card payments are not refused.** A Stripe payment for one period is already paid when the webhook arrives, so it is recorded as before. The student picker hides card when it starts above 1, so this only happens with an old app or a stale page.
6. **No early-end rule.** Staff can still end a membership at any time. MatOps tracks no debt for unpaid minimum periods.

## Data

Migration `0027_min_periods`, structure only: `access_plan.min_periods smallint not null default 1` with the check `access_plan_min_periods` (1 to 12). The column default gives every existing plan 1. No backfill.

## Not done

- Joining fees, early-end blocks, debt tracking, class limits and packs (other tickets of the epic, or out of scope).

## Addendum, 2026-12-08: owner override

The minimum remains strictly enforced for students (`claimMonth`) and managers (`recordPurchase`, `markMonth`). Owners can now override the minimum on `recordPurchase`, `confirmClaim` and `markMonth` (with a warning notice in Record payment) so manual exceptions and prior-rule payments can be recorded without editing the plan.
