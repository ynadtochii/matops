# Epic: Membership rework (dates, period length, people first)

Status: in progress

## Destination
An owner tracks every payment on the student it belongs to, with clear paid on and valid until dates. The academy picks calendar months, rolling by month, or rolling every N weeks. The Memberships page holds only plans and setup.

## Context
- Payments are switched off by default per academy (`entity.membership_enforced_at`, ADR 154, 160). The live academy in production uses them.
- ADR 163 made periods roll from the start day. ADR 164 lets the owner set the start when confirming a claim.
- Built on `dev`, not committed (2026-11-30):
  - ADR 166: Record months takes a Paid on day (owner may backdate 3 months), every payment date change is kept (`earlier_anchors`), date history list, paid on and valid until shown to owner and student. Migration `0024_earlier_anchors`.
  - ADR 167: the gym picks rolling or calendar months (`membership_policy.period_mode`). Migration `0025_period_mode`.
- Today the Memberships page (`apps/nextjs/src/app/_components/memberships-screen.tsx`) has To check, Months, Plans and Setup. Payment status for one person shows in three places: To check, the Months board and the student's Membership tab (`member-detail.tsx`). The Students list (`members.tsx`) already shows a red tag for an unpaid month or cash to check.
- Period math lives in one file: `packages/domain/src/membership-period.ts` (`periodStart`, `anchorIndex`, `periodOf`, `nextPeriod`).
- Backend reads that the move can reuse: `accessPlan.claims`, `accessPlan.monthBoard`, `accessPlan.forUser`, `membership.members` (has `membership.verdict`).

## Decisions
- Rolling is the default for every gym: the owner wants rolling first. Not picked: calendar by default.
- The owner converts the live academy's old calendar memberships by hand with Record months, no script: one academy, the owner knows every member. Not picked: a data fill script.
- Backdating Paid on is owner only, up to 3 months back: limits mistakes, managers record today only. Not picked: no limit.
- Recording a payment always sends Paid on, so in rolling mode the payment day moves to that day: this is the rolling-first rule. Not picked: keep the old "after the last paid month" start.
- Switching rolling or calendar never rewrites existing memberships: no silent date moves for live students. Not picked: convert on switch.
- A change of the setting applies to new memberships only, and the period length is saved on each membership: same reason. Not picked: read the length from the gym setting every time.
- Destination as written above: confirmed 2026-12-02.
- Rolling every N weeks takes N from 1 to 8, default 4: covers weekly to two-monthly gyms at no extra cost. Not picked: only 1, 2 and 4.
- Period length is one gym setting, saved per membership (ADR 168): a per-plan override can come later with no data change. Not picked: a per-plan setting now.
- Instructors never see payment status, filters or payments to check, in the UI or from the server: money stays with owners and managers. Not picked: read-only status for instructors.
- The Members tab gets one summary line for owners and managers ("This period: 18 paid · 4 unpaid · 2 to check · 1,080 €") in place of the Months board: keeps the monthly check without a report page. Not picked: a separate report.
- Delivery order: (1) the user runs the 166/167 tests, then commit and deploy; (2) period length, ADR 168, migration 0026; (3) people first, ADR 169, no migration. One PR and one deploy each: a date-model change and a screen move stay apart, so problems on the live academy are easy to trace. Not picked: one combined PR.
- Payments to check live in the Students Requests tab as a second group under join requests; the tab badge and the nav badge count both: one inbox, no fifth tab on phones. Not picked: a separate tab.
- The sidebar item is renamed Plans; the URL stays `/memberships` and old `?tab=to-check` / `?tab=months` links redirect to Students: old links keep working. Not picked: a new URL.
- With weeks, prices say "per 4 weeks", and Pay ahead, Record months and the discount rule count in periods with the weeks shown ("3 periods (12 weeks)"); month gyms keep "month": the price must match what the student pays for. Not picked: always "month".
- Dashboard "Needs you" payment items open `Students?tab=requests` and `Students?tab=members&pay=unpaid`: follows the one-inbox decision.
- The Expo app changes only its price and period wording for weeks: it already shows paid on, valid until and due dates as plain dates.

## Open questions
None.

## Fog
None.

## Out of scope
- "Valid until a set day" (for example the end of the year): not asked for now.
- Students backdating their own payments: owner only.
- Proration of shortened or stretched periods: gyms settle money themselves.
- CSV import on the 1st: kept as ADR 163 says.
- Card payments for more than one period: ADR 161 rule stays.

## Design
- **Setup, Membership periods:** one choice with three options. Calendar months (everyone pays on the 1st). Rolling by month (same day next month, short months end on their last day). Rolling every N weeks (N x 7 days; the row says "Every 4 weeks means 13 payments a year").
- **Saved per membership:** `access_assignment.period_weeks` (null means months), copied from `membership_policy.period_weeks` when the membership is made. Calendar mode ignores weeks, and the server refuses that mix.
- **Period math:** `PeriodSchedule` gets `periodWeeks`; `periodStart` and `anchorIndex` use week math when it is set.
- **People first:**
  - Memberships page keeps Plans and Setup only.
  - Students, Members tab: a payment column (plan, valid until or unpaid since) and filters All, Unpaid, Due soon, To check. Replaces the Months board.
  - Students: payments to check, reusing `to-check.tsx` rows and the `confirm-claim.tsx` dialog. Replaces To check.
  - Member detail, Membership tab: stays the one place to act.
  - Dashboard links and badges point at Students. Old `/memberships?tab=` links redirect.
  - `membership.members` gains `paidOn`, `validUntil`, `deadline` so the list needs one query.

## Slices
Parent: #34. Each slice is its own PR, stacked on the one before it; none are merged by the run.
1. #35 Ship paid on, date history and rolling or calendar (ADR 166, 167). mode:human, db:migration.
2. #36 Rolling period length: by month or every N weeks (ADR 168). mode:human, db:migration. Blocked by #35.
3. #37 People first: payments live on Students, Memberships becomes Plans (ADR 169). mode:human. Blocked by #36.

## Log
- 2026-12-02: epic file made from the conversation. ADR 166 and 167 built on `dev`, not committed, tests not run.
- 2026-12-02: all nine open questions answered with the recommended answers. ADR 168 written as proposed. Status set to ready to slice.
- 2026-12-02: sliced into #35, #36, #37 under epic #34. Run as stacked PRs, not merged.
- 2026-12-02: #36 built on `epic/membership-rework-2` (ADR 168 accepted). Migration `0026_period_weeks` not applied anywhere. Tests written, not run.
- 2026-12-02: #37 built on `epic/membership-rework-3` (ADR 169 accepted). No migration. Payments live on Students; the Memberships page keeps Plans and Setup and is called Plans. Tests written, not run.
