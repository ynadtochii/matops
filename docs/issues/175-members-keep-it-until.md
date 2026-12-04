# 175: Members keep it until

**Status:** accepted, 2026-12-04. API, web and app built; suites not run here. Builds on ADR 170 (minimum periods, the payment check pattern), ADR 173 (an ended membership) and ADR 174 (sale dates). Epic: issue #53, ticket #56.

## Problem

An owner sells a plan for a time, for example a Founders price. After the sale, the owner wants its members to keep the price only until a set day, then move to a new plan. Today a member keeps a plan for as long as they pay.

## Decision

1. **One optional day on a plan.** `access_plan.members_keep_until` (date, nullable, added by `0030_plan_sale_dates`). Empty means no limit. The day is included, in the academy time zone. The owner sets or clears it in Plans with `accessPlan.setKeepUntil` (owner procedure). A separate setter, not a third field on `setSaleDates`, because it is its own row on the plan card and has no rule tying it to the sale days.
2. **Who it binds.** `keepUntilBinds(until, startsOn)` in `packages/domain/src/membership-access.ts`: the day binds a membership that started on or before it. A membership staff give after the day is an exception for one person, so the day does not limit it.
3. **Payment rule.** `periodPayable(plan, { startsOn, periodStart, today })` in `packages/domain/src/student-membership.ts`. While the plan is on sale (`saleState` is `on`), any period can be paid, so a payment can cover up to 12 periods past the day. Otherwise (after the sale, or before it starts) only periods that start on or before the day can be paid. `keepUntilProblem` and `requireKeepUntil` in `packages/api/src/purchase-write.ts` apply it in every payment path, the same paths as ADR 170: `quotePurchase` (a several-period claim, Record months, a confirm with changed months), the single-period `claimMonth`, and `markMonth` when it marks an unpaid period paid. The server answers BAD_REQUEST with "This plan ends on 31 Jan 2027. A payment can only cover periods that start by then."
4. **Card payments are accepted.** The Stripe webhook still marks the period paid, because the money is taken. When the period breaks the rule, the `card_payment` row gets `needs_review` with the reason, so it shows in Card payments to check.
5. **Ended.** `membershipEnded` takes `keep: { until, startsOn, day, periodPaid }` next to `pack`. A membership is ended when the day binds it, the day being judged is after it, and the period that holds that day has no payment (any status but `unpaid` counts, so a claim waiting for a check or a declined one still holds the membership). `loadMembershipAccess` judges each day (now and the class day) in its own period. `studentPlan.choose` and `accessPlan.mine` judge today. An ended membership does not cover, so booking says "Choose a membership to book classes at ...", Membership shows the plan list, and choosing a plan sets the old membership to `cancelled` and keeps its rows (ADR 173).
6. **The pay picker stops at the day.** `accessPlan.mine` gives `upfront.periods` only the periods that can be paid, and `maxMonths` is their count. With none, `upfront` is null.
7. **End notice.** `accessPlan.mine` returns `endNotice` ("Your plan, Founders, ends on 31 Jan 2027. After that, choose a new plan.") on an active membership the day binds. The web shows it on the membership card and the pay step; the app shows it on the Membership screen and the pay step. `accessPlan.forUser` returns `keepUntilLabel`, and the staff Membership tab says "Plan ends on 31 Jan 2027. After that, they choose a new plan."
8. **Staff give it again.** `accessPlan.assign` does not read the day. After the day, `assignOne` does not restore an old membership of the plan that the day binds, so staff End it and assign again, and the new membership starts today and is not bound.
9. **Code removed.** `usedUpPacks` is gone. Its callers read `packClassCounts` and call `membershipEnded` with both parts.

10. **The day is not before the sale ends.** `keepUntilDateProblem` in `student-membership.ts` refuses a keep-until day before `onSaleUntil`. `setKeepUntil` and `setSaleDates` both check it and answer BAD_REQUEST with "Members keep it until cannot be before the last day on sale." With no sale end, any day is allowed.
11. **The minimum stops at the day.** A first payment that covers every period up to the day meets the plan's minimum, even when that is fewer periods than the minimum. `requireMinimumPeriods` takes the covered periods and accepts when the next period cannot be paid. `mine` caps `upfront.minMonths` at the number of payable periods.
12. **A class after the day, while today is paid.** Booking that class says "Your plan ends on 31 Jan 2027. You can book classes up to that day.", or "Pay for the period of this class to book it." when that period can still be paid (`keepUntilBookingReason`). "Choose a membership" would be wrong here, because the Membership page still shows the current plan. `loadMembershipAccess` returns it as `keepUntilReason`, and `bookingGate` uses it for a `not-covered` verdict.

## Data

No migration. `members_keep_until` came with `0030_plan_sale_dates`.

## Not done

- Moving members to another plan on their own, and reminders before the day (out of scope for the epic).
- The Members list and Bookings to review still read a membership past the day as covering, as ADR 173 left for used-up packs.
- Staff Record months has no upper limit in its picker; the server refuses a payment past the day.
