# 169: Payments live on Students, Memberships becomes Plans

**Status:** accepted, 2026-12-02. API and web built; suites not run here. Builds on ADR 160 (Memberships tabs), ADR 166 (paid on and valid until) and ADR 168 (period length). Epic: `docs/epics/membership-rework.md`. Supersedes the To check and Months tabs of ADR 160.

## Problem

Payment status for one person shows in three places: To check, the Months board and the student's Membership tab. The Students list shows only a red tag. An owner who checks payments goes to a separate page and then back to the student to act.

## Decision

1. **`membership.members` returns a `pay` object per row** for owners and managers while payment is on: plan name, period start, paid, claimed, payment required, paid on, valid until, deadline, overdue and the period's amount. It reuses the Months board read (`loadMonthBoard`, extracted from `accessPlan.monthBoard`), so the list needs one query. A person with several memberships shows the first unpaid one.
2. **Instructors get no payment data.** For an instructor, `pay` and `membership` (the standing with its verdict) are null, and the server skips both reads. Before this change an instructor got `membership.verdict`; the stricter rule wins.
3. **Students, Members tab** (owners and managers, payment on): each row shows the plan and "Valid until {day}", "Unpaid since {day}", "Payment to check" or "No payment required". Filters **All**, **Unpaid**, **Due soon** (paid until 7 days from now or less, or unpaid with a deadline in the next 7 days) and **To check**, addressable as `?pay=all|unpaid|due|check`. One summary line: "This period: N paid · N unpaid · N to check · total", where the total is the sum of this period's price for paid rows.
4. **Students, Requests tab:** a second group, **Payments to check**, under join requests, for owners and managers. It holds the old To check sections: payment claims with the Confirm dialog, card payments to check, missing memberships and bookings that need attention. The tab count adds them. Students opens on Requests when anything is waiting, payments included.
5. **The sidebar badge on Students** adds the gym's payment claims for owners and managers. The Memberships item no longer has a badge.
6. **Memberships page keeps Plans and Setup** and the sidebar item reads **Plans**. The URL stays `/memberships`. `?tab=to-check` (and the older `check`, `payments`, `access`) redirects to the first academy's Students Requests tab, and `?tab=months` to Students Members with `pay=unpaid`.
7. **Dashboard "Needs you"** adds **Payments to check** (opens `?tab=requests`) and **Unpaid memberships** (opens `?tab=members&pay=unpaid`) for owners and managers while payment is on.
8. **The member's Membership tab stays the place to act.** Nothing changes in how payments are recorded or confirmed.

## Data

No migration. `accessPlan.monthBoard` stays, because Plans and tests still read it. Its rows gain `claimed`.

## Not done

- No separate money report.
- The sidebar badge counts payment claims only, not card payments to check or access items. The Requests tab count includes all of them.
- The Months board component is deleted. Its Due date and Mark paid buttons now live only on the member's Membership tab.

## Addendum, 2026-12-02: review fixes

- **One badge rule.** The Students sidebar badge now counts the same payment items as the Requests tab: payment claims, card payments to check, active students with no covering membership and bookings that need attention. It counts them only for an owner or manager, and only while payment is on. The server reads them in `readPaymentsToCheckCount` (`packages/api/src/router/stats.ts`). This replaces the "Not done" note about the badge counting claims only. Card payments and bookings count up to 50 each, as the lists show.
- **Dashboard Unpaid memberships** counts only non-pending students, the same rows the `?pay=unpaid` list shows.
- **Pay line.** A paid period with no known end shows **Paid**. A period past its deadline says **Overdue since {day}**, so the state is not shown by color only. A row with a pay line no longer also says no membership covers the branch.
- **No membership filter.** `?pay=none` lists students with no active plan covering today (no `pay`).
- **Summary wording.** Periods are rolling and differ per person, so the line reads "N paid now · N unpaid · N to check · N with no membership · {total} paid for current periods".
- **Fresh pay lines.** The app shell listens for every successful `accessPlan.*` and `cardPayment.*` mutation and refreshes `membership.members` and the navigation badge, on any screen.
- **Lighter read.** `membership.members` calls `loadMonthBoard(db, { payOnly: true })`, which skips the coverage and due date change reads, and indexes rows by person once.
- **Pure rules.** `payMatches` and `paySummary` live in `packages/domain/src/member-pay.ts`, with tests.
- `/memberships?tab=` given twice uses the first value.

## Addendum, 2026-12-03: missing memberships are not requests

- **Problem.** Payments to check listed every active student with no covering membership, and the Requests count and the Students badge counted them. At the live academy that put 13 students under Requests who had asked for nothing, so the tab and badge read as 13 waiting requests.
- **Decision.** Missing memberships leave Payments to check, the Requests tab count (`useToCheckCount`) and the badge (`readPaymentsToCheckCount`). Members already lists these students under **No membership** (`?pay=none`) and counts them in its summary, so nothing is lost. Plans, Setup still names them. This replaces "active students with no covering membership" in the One badge rule above.
