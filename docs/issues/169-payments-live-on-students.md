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
