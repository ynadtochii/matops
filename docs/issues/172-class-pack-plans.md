# 172: Class pack plans

**Status:** accepted, 2026-12-04. API, web and app built; suites not run here. Builds on ADR 126 (one access rule), ADR 159 (students choose and claim), ADR 161 (pay ahead), ADR 163 and ADR 168 (periods), ADR 164 (confirm a claim with a start day), ADR 166 (Paid on). Epic: issue #43, ticket #46.

## Problem

Some gyms sell a pack: 10 classes, used within 12 weeks, paid once. Every MatOps plan is a period plan that renews. `access_assignment.period_weeks` allows 1 to 8 weeks, so a 12-week pack does not fit, and a period plan keeps asking for the next period.

## Options

1. **One `membership_month` row for the pack, on a membership that ends with the pack.** The pack is a normal membership (`access_assignment`) on a pack plan. Its only period lasts the whole pack, and its `end_month` is the pack's end date. The payment is the one `membership_month` row of that period. Claim, confirm, Record months, Mark paid, the Members payment line, deadlines and the access verdict already read that row.
2. **A `membership_purchase` row with the class count and the end date.** The purchase row today only groups the month rows of a prepaid run. The claim, confirm and Record flows and the access verdict read month rows, not purchases. A pack held only on a purchase row would need a second reader in each of them, or a month row beside it anyway.

**Chosen: option 1.** It reuses the claim, confirm and Record months flow with no new payment table and no new reader. Option 2 was not picked because it adds a second place to read payment state, which every flow would have to learn. A variant of option 1 put an `ends_on` column on `membership_month`; it was not needed, because the membership's own `end_month` already stops it from renewing and already bounds the period.

## Decision

1. **Plan type.** `access_plan.kind` is `period` (the default, every existing plan) or `pack`. A pack sets `pack_classes` (1 to 999) and `pack_weeks` (1 to 52). The check `access_plan_kind_shape` keeps the pack fields on packs only, and keeps a pack free of a discount, a minimum above 1 and a class limit. `accessPlan.setDiscount`, `setMinPeriods` and `setClassLimit` refuse a pack.
2. **Owner only.** `accessPlan.create` takes `pack: { classes, weeks }` from the owner only. The classes and weeks cannot change later, so every pack sold on a plan means the same. To sell a different pack, the owner adds a plan and archives the old one. Price, coverage, ways to pay, the student switch and archive work as on any plan.
3. **A pack is one membership.** `assignOne` starts a pack on the day it is chosen or assigned, in both period modes, with `period_weeks` set to the pack weeks and `end_month` set to the start plus 7 x weeks (`packEndsOn`). So `periodOf` returns one period for the whole pack, and `runningOn` drops it from its end day. Migration `0029` raises the `access_assignment.period_weeks` check to 52; the academy setting stays 1 to 8.
4. **From the day it is paid.** When the start of a pack moves, its end moves with it (`moveStartTo`). Confirming a claim moves the start to the cash day or the reported day (ADR 164), in rolling mode. Record months with a Paid on day starts the pack on that day (`recordStart` with `pack`), before or after the day it was chosen. A pack that is paid or claimed refuses a second Record (`pack_paid`).
5. **One payment.** A pack pays one period. Its claim and Record use the existing writes with 1 period; more periods fail, because they fall after the end. `accessPlan.mine` returns no `upfront` for a pack, so students see no months picker and no Pay ahead, and `claims` caps the months at 1. Card payment is out of scope: `mine` returns no card link for a pack and `studentPlan.options` sends `cardLink: false`.
6. **Access.** `membershipAccess` is unchanged. A paid pack admits like a paid period while it runs. From its end day it runs no more, so the verdict is `not-covered`. `bookingGate` then says "Your class pack is valid until 9 Dec 2026. Choose a new plan to book classes after that." (`packEndedReason`), from `packEndedOn` in `loadMembershipAccess`. Several memberships keep the union rule: any one that admits is enough.
7. **A new pack.** After a pack ends, the student has no running membership and chooses a plan again. `assignOne` writes a new membership, because the old one no longer applies. Staff can give the pack again from the Membership tab once the old one stopped running.
8. **Screens.** Plans: New plan has a Type (Membership or Class pack), with Classes and Valid for weeks. A pack shows "€60 for 10 classes, valid 12 weeks" and a Class pack row, without Pay ahead, First payment, Classes or the card chip. Students see the pack and "once" in the plan list. The Membership tab names the pack and its classes, shows Valid until, and calls the button Record payment. Members shows the plan and valid until day as for any membership.

## Data

Migration `0029_class_packs`, structure only: `access_plan.kind text not null default 'period'`, `pack_classes smallint`, `pack_weeks smallint`, check `access_plan_kind_shape`; `access_assignment_period_weeks` dropped and added again with 52 as the top. No backfill: existing plans read `period`.

## For ticket #47

Count the classes of a pack between its payment row's `month` (the paid day, which is the membership's start) and the membership's `end_month`, against `access_plan.pack_classes`. `classesUsedBetween` in `packages/domain/src/class-limit.ts` already counts between two dates.

## Not done

- Counting classes used (ticket #47). Until then a paid pack admits until its end date.
- Buying a second pack while one still runs. The student waits for the end, or staff end the old one first.
- In Calendar months mode, confirming a claim does not move the pack start, as for any membership there; Record with a Paid on day does.
- Card payment for packs, and packs for visitors.

## Addendum, 2026-12-04: pack class count (ticket #47)

A pack now counts its classes. The rule is the class limit of ADR 171, with no second counter.

1. **Same count.** `planClassLimits` in `packages/api/src/class-limit.ts` reads `pack_classes` as the limit of a pack plan. The pack's one period runs from the payment row's `month` (the paid day) to `end_month`, so `classLimitMessage` counts it with `classAllowance`. A class counts when it is booked or marked present and not cancelled. One class counts once. A cancelled booking gives the class back.
2. **Messages.** When a pack blocks, the gate says "Your pack is used up. Ask your gym about a new plan." (`PACK_USED_UP`). A plan with a class limit keeps "8 of 8 classes used this period." From the pack's end day, `packEndedReason` says "Your pack has ended. It was valid until 9 Dec 2026. Choose a new plan to book classes.", even with classes left. For a class after the end of a pack that still runs, it keeps the ADR 172 text. `loadMembershipAccess` returns `packEnded` with today, so the gate can tell the two apart.
3. **Same gate.** `booking.book` and the desk check-in pass the class id and are refused. Staff roster marks never call the gate and still count. With payment off nothing is counted.
4. **Screens.** `accessPlan.mine` returns `classes: { used, limit }` for a pack. Staff get the same count from `accessPlan.packClassesFor`, a branch procedure, because `forUser` runs at the organization tier and cannot read class rows under RLS. Students see "6 of 10 classes left." beside Valid until, on the web and in the app. The Membership tab shows "Class pack of 10 classes · 6 of 10 classes left".

No migration.

### Not done

- A used-up pack still runs until its end date, so the student cannot choose a new plan before then. Staff end it first and give a new one.
- Packs for visitors, refunds and moving classes between packs.

## Addendum, 2026-12-04: a pack always starts on the paid day

Decision 4 left two paths where a pack kept the day it was chosen instead of the day it was paid. Both now start it on the paid day.

1. **Record payment by a manager.** A manager cannot send a Paid on day, so `recordPurchase` used the running period and kept the old start. For a pack it now places the payment on today through `placeRecordedMonths`, the same path as the owner's Paid on day. A pack whose window had already passed can now be recorded too. A second Record on a paid pack is refused with `pack_paid` (CONFLICT).
2. **Confirm a claim in Calendar months mode.** `confirmClaim` moved the start only in rolling mode. A pack does not follow the 1st of the month, so it now moves in both modes. The "Not done" line about Calendar months no longer applies.
3. **Class counts are per academy.** As in ADR 171, the pack count reads class rows under RLS for one academy. A pack that covers more than one academy counts each academy on its own. The first release has one academy per gym.

## Addendum, 2026-12-04: a used-up pack has ended

ADR 173 replaces the "used up" lines above. A pack with no classes left no longer covers, booking says "Choose a membership to book classes at ...", and the student chooses a new plan on their own. `PACK_USED_UP` is removed.
