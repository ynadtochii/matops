# 176: Joining fee on a plan

**Status:** accepted, 2026-12-07. API, web and app built; domain, db, validator and api suites passing. Builds on ADR 159 (students choose and claim), ADR 161 (pay ahead), ADR 164 (confirm a claim), ADR 166 (record months with Paid on), ADR 170 (minimum periods) and ADR 172 (class pack plans).

## Problem

Some gyms charge a one-time joining (registration) fee when a new student starts a membership. Today a student's first payment only covers the plan's period price (times any minimum periods), so owners have to collect joining fees outside MatOps or enter custom totals by hand without an itemized breakdown for the student or for staff verification.

## Options

1. **Bundle the joining fee into the first payment on `membership_purchase`.** Add an optional `joining_fee_minor` on `access_plan` (in the plan's currency) and store the charged/waived fee on `membership_purchase`. The student sees a clear breakdown (`periods + joining fee = total`) and makes one payment with one proof; staff verify and confirm the same breakdown in one dialog.
2. **A separate one-time fee invoice and payment flow.** Adds a second transfer/proof step for the student, a second item in Payments to check, and a second rule in the booking gate.

**Chosen: option 1.** It matches the student-friction principle (one payment, one proof) and reuses the existing claim, confirm, Record months and access-gate flows with no new payment state machine.

## Decision

1. **Per-plan, owner-only setting.** `access_plan.joining_fee_minor` (integer, nullable, `> 0` when set; null means none), in the plan's currency. The owner sets it in New plan or on the plan card (`accessPlan.setJoiningFee`, owner only). Managers see it read-only; instructors never see it. Class packs (`kind = 'pack'`) cannot carry a joining fee. Changing the fee affects future first payments only; already-paid and already-claimed payments keep their recorded amount.
2. **Applies only to students who never had a membership before.** A pure domain rule checks whether the person has any prior confirmed membership payment (`membership_month.status = 'confirmed'`) in the organization, across **any** plan—**class packs included**.
   - A student who chooses a plan and swaps before paying still has no confirmed payment, so the new plan's joining fee applies.
   - Once a student has had any confirmed membership (period plan or class pack), renewals, plan switches and returning memberships do not charge a joining fee again.
   - Existing members with confirmed payments are unaffected when a plan adds a joining fee.
3. **Bundled into the first payment, outside discounts.** On an eligible first payment, `total = periods_subtotal + joining_fee`. Pay ahead discounts (ADR 161) apply to the periods subtotal only, never to the joining fee. Stacks with Minimum periods (ADR 170): for example, €69/month with a 2-month minimum and a €20 joining fee totals `2 months €138 + €20 joining fee = €158`.
4. **Full breakdown for student and staff.**
   - **Student — Choose a plan (web and app):** Each plan card shows all requirements upfront before choosing: period price, minimum periods (when > 1), `+ €20 one-time joining fee` (when eligible), and the starting first-payment total (e.g. "First payment from €158").
   - **Student — Pay step (web and app):** Shows an itemized breakdown (`N months/periods`, any Pay ahead discount, `Joining fee (one-time)`, `Total due`) that updates live with the months picker, before the student picks how to pay and taps **I paid**.
   - **Owner / Manager — Confirm claim (`Students → Requests`) and Record payment (`Member detail → Membership`):** Shows the exact same breakdown (`periods + joining fee = total`) so staff verify the full amount against the receipt or cash. Payment history on the Membership tab shows the joining fee paid (or waived) alongside the first payment.
5. **Owner-only waiver on Record payment.** When recording a first payment in person for an eligible student, only the owner can waive the joining fee (recalculating the total without it) or enter a custom total. Managers record the calculated total as-is. On Confirm claim, the student has already paid, so staff verify the receipt breakdown and owners can still use Different total if a different amount arrived.
6. **Card (Stripe Payment Link) hidden on first payment with a joining fee.** A plan's static Stripe Payment Link is fixed to one period's price, not `period(s) + joining fee`. Following ADR 161 and ADR 170, Pay by card is hidden on the first payment whenever a joining fee applies (the student pays by bank transfer, MB WAY, cash, or another enabled method) and appears normally on renewals. If a Stripe webhook still arrives for one period (e.g. from a stale client), it is not refused and lands in Card payments to check as before.
7. **Storage and period totals.** A first payment that includes (or explicitly waives) a joining fee writes a `membership_purchase` row—even when covering 1 period—carrying `joining_fee_minor`, `joining_fee_waived`, and `total_minor` (`periods_subtotal + joining_fee_minor`). Each `membership_month.price_minor` continues to store only its period price, so existing current-period revenue summaries stay accurate.
8. **Rejected claims.** If a first-payment claim is rejected, the student still has no confirmed payment and still owes the joining fee when submitting again.

## Data

Migration `0031_joining_fee`, structure only (no backfill):

- `access_plan.joining_fee_minor integer` (nullable), check `access_plan_joining_fee_sane` (`joining_fee_minor is null or joining_fee_minor > 0`), and `access_plan_kind_shape` updated so `kind = 'pack'` requires `joining_fee_minor is null`.
- `membership_purchase.joining_fee_minor integer not null default 0` (check `joining_fee_minor >= 0`) and `membership_purchase.joining_fee_waived boolean not null default false`.

## Not done

- Paying a joining fee via a separate "first payment" Stripe Payment Link or dynamic Stripe Checkout.
- An academy-wide joining fee setting (fees live per plan).
- Automatically re-charging a joining fee to returning former members (an owner can still set a custom total on Confirm / Record if needed).
- Joining fees on class packs.
