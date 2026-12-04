# 173: Choose again after a used-up pack

**Status:** accepted, 2026-12-04. API, web and app built; suites not run here. Builds on ADR 126 (one access rule), ADR 128 (restore on assign), ADR 159 (students choose), ADR 172 and its addenda (class packs and their count). Epic: issue #53, ticket #54.

## Problem

A class pack with no classes left still counts as an active membership. Booking says "Your pack is used up. Ask your gym about a new plan.", and `studentPlan.choose` refuses a new plan with "You already have a membership. Ask your gym to change it.", because the pack is paid. Staff have to end the pack before the student can buy the next one.

## Options

1. **Reuse the `cancelled` status.** When the student chooses a new plan, the used-up pack gets `status = 'cancelled'`, the same write as the staff End button. Its `end_month`, its `membership_month` rows, its purchases and its date changes stay.
2. **Move `end_month` to today.** The pack would stop running from today. The check `access_assignment_period_ordered` needs `end_month > start_month`, so a pack paid and used up on the same day cannot end today. It would also change the end date staff see.
3. **A new status, such as `ended`.** It needs a migration for the status check, and every reader of `status` would have to learn it.

**Chosen: option 1.** It needs no migration and no new reader. The partial unique index `access_assignment_one_per_plan_person_start` already ignores cancelled rows, so the student can buy the same pack again on the same day.

## Decision

1. **One rule.** `membershipEnded({ pack })` in `packages/domain/src/membership-access.ts` says a membership is ended when it is a pack and its classes used reach its classes. A period membership passes `pack: null` and never ends here. Ticket #56 adds a plan keep-until date to this same rule.
2. **Ended does not cover.** `ApplicableAssignment` and `BannerMembership` get an optional `ended`. `coveringAssignments` and `membershipBanner` skip an ended membership. So the verdict is `not-covered`, booking and the desk check-in say "Choose a membership to book classes at ...", and the student's Membership page shows the plan list (banner `choose_plan`).
3. **Where it is counted.** A class counts against one pack only. The new pack and the used-up one can share days, so a class booked on the old pack must not count again on the new one. `packClassesUsed` in `packages/domain/src/class-limit.ts` gives each class to the first pack bought whose period holds it and still has room. A class no pack has room for stays on the first pack that holds it, so staff still see a pack over its count. `packClassCounts` in `packages/api/src/class-limit.ts` runs it over all of the person's packs: active and suspended ones, and cancelled ones with a confirmed month. `usedUpPacks` applies the rule to those counts. `loadMembershipAccess` leaves out the class being booked or checked in, so a class the pack already counts can still be booked again or checked in. `accessPlan.mine`, `accessPlan.packClassesFor` and `studentPlan.choose` read the same counts. `classLimitMessage` no longer counts packs: a pack that still covers has room.
4. **Choosing again.** In `studentPlan.choose`, a used-up pack is not "a membership you already have". The existing checks run on the other covering memberships only: a paid one still refuses, and an unpaid first choice is still deleted (spec FA2). The used-up pack is set to `cancelled` in the same transaction, then the new plan is assigned. It is never deleted.
5. **A student never restores.** `assignOne` takes `restore: false` from `studentPlan.choose`. With it, a cancelled or suspended membership of the same plan is not brought back; a new one is written. Staff assign keeps the ADR 128 restore rule.
6. **Staff view.** The Membership tab lists the old pack with an "ended" badge (the label for `cancelled`), its dates, purchases and date changes.
7. **Message removed.** `PACK_USED_UP` is gone. A used-up pack no longer reaches `classLimitMessage`, because it does not cover. `planClassLimits` returns the limit only.

## Data

No migration. The ended pack is a `cancelled` `access_assignment` row with its original `end_month`, and its `membership_month` rows stay.

## Not done

- The Members list and Bookings to review still read a used-up pack as covering, because they do not count classes. They change once the student chooses a new plan.
- Staff giving the same pack again still restores a cancelled pack that runs today (ADR 128). Staff can give a different plan.
