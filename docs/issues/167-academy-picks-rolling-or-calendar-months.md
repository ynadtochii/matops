# 167: The academy picks rolling or calendar months

**Status:** accepted, 2026-11-30. API, web built (2026-11-30); suites not run here. Builds on ADR 163 (rolling periods) and ADR 166 (record a payment with the day it was paid).

## Problem

MatOps is sold to many gyms. Some sell a month from the day the student joins (rolling). Others charge every student on the 1st of the month (calendar months). Since ADR 163 every new membership rolls, and ADR 166 moves the payment day to the day a payment was recorded. A calendar-month gym has no way to keep everyone on the 1st.

## Decision

1. **One setting per gym: Membership periods.** The owner picks **Rolling** or **Calendar months** in Memberships, Setup (owner only, like the other Setup rows). It is stored in `membership_policy.period_mode` (`rolling` or `monthly`). A gym with no policy row, and every existing gym, is Rolling.
2. **Rolling** is ADR 163 and ADR 166 as built.
3. **Calendar months:**
   - A new membership (staff assign, student choice, the start moved by Confirm or Record months) starts on the 1st of the month of its start day. `starts_on` keeps the real join day, so the first-period grace (ADR 163 item 4) still counts from the join day.
   - Record months never moves the payment day. The months start at the first free month from the month that contains Paid on. Paid on is still saved, so both sides still see the day the money came in. Only the owner backdates, as in ADR 166.
   - Confirm in To check does not offer **Starts on**. Months stays.
   - **Payment date** (`changePaymentDate`) is hidden and refused: the payment day is always the 1st. **Set due date** stays.
4. **Switching does not rewrite memberships.** A switch changes how new memberships start and whether recording a payment moves the payment day. Existing memberships keep their anchor and their earlier changes. The Setup row says this.
5. **Pure rule:** `periodStartFor(day, mode)` gives the day itself (rolling) or the 1st of its month (monthly). `recordStart` takes the mode.

## Data

Migration `0025_period_mode`, structure only: `membership_policy.period_mode text not null default 'rolling'` with a check for the two values.

## Not done

- No tool converts every membership at once after a switch. The owner moves rolling members to the 1st with Record months (Paid on the 1st) or leaves them.
- No mix of modes per plan.
