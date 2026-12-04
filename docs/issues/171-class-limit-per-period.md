# 171: Class limit per period

**Status:** accepted, 2026-12-04. API, web and app built; suites not run here. Builds on ADR 126 (one access rule), ADR 150 (desk check-in), ADR 163 and ADR 168 (periods). Epic: issue #43, ticket #45.

## Problem

Some gyms sell a plan with a set number of classes, for example 8 classes a month. MatOps lets every member with an active, paid membership book any number of classes.

## Decision

1. **One setting per plan.** `access_plan.classes_per_period`, a whole number from 1 to 999, or null for no limit. Null is the default, so every existing plan works as before. The owner sets, changes or clears it on the plan in Plans (`accessPlan.setClassLimit`, owner only).
2. **What counts.** A class counts when, inside the period, the person has a participation that is booked or marked present, on a class that is not cancelled or deleted. A cancelled booking does not count. One class counts once. The class's day is its start date in the membership time zone. The pure rule is in `packages/domain/src/class-limit.ts`: `classesUsedBetween` counts classes between two dates, and `classAllowance` returns used, left and whether one more class fits.
3. **Which period.** The period that contains the class being booked, for each membership that admits the person on that day. So booking a class in the next period counts against the next period, and the count starts again each period.
4. **Union rule.** `blockingAllowance` blocks only when every admitting membership that covers the academy is at its limit. One unlimited membership, or one with classes left, is enough.
5. **One gate.** `bookingGate` takes the class id and asks `classLimitMessage` in `packages/api/src/class-limit.ts`. `booking.book` and `checkInMember` (the desk) both pass the class id, so both are refused at the limit with "8 of 8 classes used this period." A class that already counts is never refused, so booking it again or checking in to a booked class still works. `booking.access` passes no class id and is not limited.
6. **Staff are never blocked.** The roster writes (`attendance.mark`, `addWalkIn`) do not call the gate. Their marks still count toward the limit.
7. **Payment off means no limit.** The gate returns before any count while `entity.membership_enforced_at` is null, and `accessPlan.mine` returns no count.
8. **Students see the count.** `accessPlan.mine` returns `classes: { used, limit }` for a limited plan, or null. The web Membership page and the app Membership screen show "3 of 8 classes used this period."

## Data

Migration `0028_class_limit`, structure only: `access_plan.classes_per_period smallint` (nullable) with the check `access_plan_classes_per_period` (null, or 1 to 999). No backfill.

## Not done

- Class capacity stays soft. No waitlists, no per-week counting, no packs (ticket #46 can reuse `classesUsedBetween`).
- The count covers classes at this academy only. A plan that covers more than one academy counts each academy on its own. The first release has one academy per gym.
