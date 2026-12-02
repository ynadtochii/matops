# 168: How long a rolling period lasts

**Status:** accepted, 2026-12-02. API, web and app built; suites not run here. Builds on ADR 163 (rolling periods), ADR 166 (paid on) and ADR 167 (rolling or calendar). Epic: `docs/epics/membership-rework.md`.

## Problem

A rolling period is always one month from the anchor (ADR 163). Some gyms sell a fixed number of weeks instead, most often 4 weeks, which gives 13 payments a year. MatOps cannot model that.

## Decision

1. **Membership periods in Setup has three options:** Calendar months, Rolling by month (the default, ADR 163 as built) and Rolling every N weeks, with N from 1 to 8 and 4 as the default. Owner only. The row says how many payments a year the choice gives, for example "Every 4 weeks means 13 payments a year."
2. **The gym default** is `membership_policy.period_weeks` (null means months). Calendar mode with weeks is refused by the server.
3. **Each membership keeps its own length.** `access_assignment.period_weeks` is copied from the gym default when the membership is made (staff assign, student choice). Changing the setting never changes a running membership, the same rule as ADR 167 item 4.
4. **Period math.** `PeriodSchedule` gains `periodWeeks`. When it is set, `periodStart(anchor, k)` is the anchor plus k x 7 x N days and `anchorIndex` divides days. Payment date changes (`earlier_anchors`) work the same way, because every segment counts from its own anchor.
5. **Wording.** With weeks, prices say "per N weeks", and Pay ahead, Record months and the discount rule count in periods with the weeks shown ("3 periods (12 weeks)"). Month gyms keep "month". The Expo app changes only this wording.
6. **Prices stay per period.** `access_plan_price` keeps its amount; a week gym's price is the price of one period. Price history still keys on the first of a month (ADR 163 item 2), and a period uses the price in force on its start day.

## Data

Migration `0026_period_weeks`, structure only: `membership_policy.period_weeks` and `access_assignment.period_weeks`, both nullable smallint with a check of 1 to 8. No backfill: null means months, which is what every row holds today.

## Not done

- No per-plan length. It can come later with no data change, because the length is already saved on each membership.
- No proration between lengths.

## Addendum, 2026-12-02: review fixes

1. **Grace is shorter than a period.** `payDeadline` takes the membership's `periodWeeks` and uses `graceDaysFor`, which caps the owner's grace days at 7 x N - 1 for N-week periods. Without the cap, 1-week periods with the default 7 grace days put every deadline on the next period start, so an unpaid student was never blocked. Every caller passes the membership's own length, so a running membership uses its own cap. Days to pay in Setup shows the cap when the saved number is higher. Month periods keep the 0 to 28 range.
2. **Switching length** keeps each holder's length, so plan prices now mean a price per new period. The Setup confirm says this. Price labels still follow the gym setting; per-holder price labels are not built.
3. **Old clients.** `setPolicy` with Calendar months and no `periodWeeks` now clears the stored weeks instead of refusing. Sending weeks with Calendar months is still refused.
4. **Calendar limits stay calendar limits.** `RECORD_BACKDATE_MONTHS` (Record months, paid on) stays 3 calendar months, which is longer than the longest 8-week period. A claim's start day may go back one calendar month or one full period, whichever is longer (`claimStartMin`), so an 8-week member who reports late can still start inside their first period.
5. **Export.** The memberships export adds `period_weeks`, and the `period_anchor` and `period_anchor_from` headers it was missing, so every value sits under its own header again. `earlier_anchors` is a list and stays out. There is no membership import to change.
6. **Payment date.** `setPaymentDate` still accepts any future date. No existing bound fits, so this is left as is.
