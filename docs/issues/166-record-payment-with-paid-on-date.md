# 166: Record a payment with the day it was paid

**Status:** accepted, 2026-11-30. API, web and app built (2026-11-30); suites not run here. Builds on ADR 161 (pay ahead), ADR 163 (rolling periods) and ADR 164 (confirm a claim). Amends ADR 163 item 5 (one anchor kept).

## Problem

Memberships roll from the day a student pays (ADR 163), but the owner cannot record that day.

- **Record months** always starts after the last paid period. Staff who forgot to mark a cash payment cannot say "she paid on 20 November for 3 months", so the membership keeps the wrong payment day.
- **Change payment date** only takes a future day and keeps one anchor. A second change re-labels older periods.
- The one live academy still has calendar memberships from before ADR 163. The owner wants to move each one by hand to the day the student really paid.
- Every date change writes an audit row, but no screen shows who changed what.
- Neither the owner nor the student sees the day a period was paid.

## Decision

1. **Two dates are the default view: paid on and valid until.** Valid until is the last day of the last paid period in a row from today (`paidUntil`). Paid on is the day the money came in: `membership_month.cash_paid_on` when set, else the day staff confirmed it (`reviewed_at`). The owner's Membership tab, the Months board, and the student's Membership screen on the web and in the app show both, and the next due date.
2. **Record months takes a Paid on day** (`accessPlan.recordPurchase`, `paidOn`). The default is today. Only the owner may send another day, which must be today or earlier and no more than 3 months back (`RECORD_BACKDATE_MONTHS`). The server refuses a manager who sends another day. Recorded months save `cash_paid_on` = Paid on. The web always sends Paid on (default today), so recording a payment always rolls the membership from that day. The API keeps the old start rule only when `paidOn` is omitted.
3. **Where the months start** (`recordStart`, pure):
   - If the period that contains Paid on is already paid or claimed, the months start at the first free period after it, as today. Paying early never cuts a paid period short.
   - If it is free and Paid on is its first day, the months start there.
   - If it is free and Paid on is later, the payment day moves to Paid on. That period ends on Paid on, and the months start on Paid on. Unpaid rows from that period on are removed. This is how the owner converts a calendar membership.
   - If Paid on is before the membership's start and nothing on it is confirmed, the start moves to Paid on, as Confirm does in ADR 164 (same overlap check on the plan).
   - Refused when a later period is paid or claimed, when a payment there was declined (open hold), when the membership is not active or already ends, or when Paid on is before the latest payment date change.
4. **Every payment date change is kept.** `access_assignment.earlier_anchors` (jsonb list of `{from, anchor}`, oldest first) keeps the changes before the latest one, which stays in `period_anchor` and `period_anchor_from`. A new change pushes the latest pair onto the list. A change in the same period as the latest one replaces it, as a correction. The period rules (`periodOf`, `nextPeriod`) walk the list, so older periods keep their real dates. This fixes ADR 163, Not done, item 3.
5. **Date history.** `accessPlan.dateHistory` (owner or manager) lists one membership's audit rows for `payment_date_changed`, `due_date_changed`, `due_date_reset` and `claim_adjusted`, newest first, with the person's name, the time and the reason. A backdated Record months writes a `payment_date_changed` row whose reason starts with "Paid on". The owner's Membership tab shows the list. The Months board says who changed a due date instead of "(date changed)".
6. **Set due date stays** (ADR 163 item 6). It is the owner's way to give one period more or fewer days.

## Data

Migration `0024_earlier_anchors`, structure only: `access_assignment.earlier_anchors jsonb not null default '[]'`. No backfill: an empty list means one anchor or none, which is what every row holds today. Old code ignores the column while the migration lands.

## Not done

- No "valid until a set day" (for example the end of the year). A purchase is still whole months.
- Students still report whole months from today. Only the owner backdates.
- CSV import and the dev seeds still anchor on the 1st (ADR 163 item 3). The owner converts the live academy by hand with Record months.
- No proration. A period cut short by a moved payment day keeps no price; its unpaid row is removed.

## Addendum 2026-12-02: managers and kept due dates

- **A manager never moves dates.** `recordPurchase` ignores `paidOn` for anyone who is not an owner, so a manager's Record months always starts at the current period, as before this ADR. It still refuses a manager's Paid on day that is not today. The web form sends Paid on only for the owner. Only the owner can move the payment day or the start, here or with Payment date.
- **Moved due dates stay where they still fit.** A payment day or start move (Record months or Payment date) now removes only the unpaid rows whose key is no longer a period start. A row on a key that still starts a period keeps its owner due date. When a row with a due date is removed, the audit reason ends with "Due date dropped for" and the period keys, so Date changes shows it. This replaces "Unpaid rows from that period on are removed" in item 3.
- **Date history is for the owner and managers**, as item 5 says. Both see the Membership tab. The list shows the day of each change and each due date in the academy time zone, not the browser's.
