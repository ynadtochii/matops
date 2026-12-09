<!-- matops — live implementation plan + scope matrix. Rules for this file live in delivery.md. -->

**Expo app follows the student web, plan [expo-web-alignment-plan.md](expo-web-alignment-plan.md)**

| Slice | DB | API | Web | Mobile | Shared | Infra |
| --- | --- | --- | --- | --- | --- | --- |
| E0 device baseline (`pnpm dev:ios`, `mobile-device-test.md`) | not needed | not needed | not needed | done (app runs, 2026-10-19) | not needed | not needed |
| E1 bug fixes: pending booking gate and copy, dues behind the payment flag, join code copy, stale comments | not needed | not needed | not needed | done | not needed | not needed |
| E2 missing features: email updates, erase request, "Joined", full rank history, feedback and Privacy, status card, Who's booked, share a class (ADR 147 addendum) | not needed | not needed | not changed | done | done (`dropInPath`, `feedbackMailto` in domain) | not needed |
| E2 photos: academy icon and avatars in the app (header, join, Profile) | not needed | done (`uploadsEnabled` on `academy.current`) | done (photo rows hide without storage) | done (needs a new dev client, not run on a device) | not needed | not needed |
| E3 redesign: web shapes, badges, tokens, Inter times, Schedule carousel and day chips, My classes tabs, class and Profile layout (ADR 141 addendum) | not needed | not needed | not changed | done | done (`tokens.ts`, date formats in domain) | not needed |
| E4 native batch: Lucide icons (`react-native-svg`), black Android icon background | not needed | not needed | not needed | done (needs a new dev client) | not needed | todo (store build) |
| E4 photo upload (F9): pick, crop, 512 px JPEG, upload, remove | not needed | done | not needed | done (needs a new dev client, not run on a device) | not needed | todo (store build) |
| E5 release: store build, remove the `checkin` router after old builds age out | not needed | todo | not needed | todo | not needed | todo |

**Academy-defined disciplines, ADR 144**

| Slice | DB | API | Web | Mobile | Shared | Infra |
| --- | --- | --- | --- | --- | --- | --- |
| Optional text, empty academy list, list management and schedule pickers | done (dev migration applied; production deploy pending) | done | done | not changed | done | production deploy |
| Single template picker with Add as the last row and three-dot edit per name | not needed | not needed | done | not needed | not needed | not needed |

**First release: one academy, approval-only booking, ADR 142**

Plan: [first-release-plan.md](first-release-plan.md). Code built, including the dead-code removal (B1-B7). Expo changed only where removed features reached it (B5, B6). Lint and typecheck pass, and the last full test run passed 1,168 tests. Browser checks were skipped by decision (plan Decision 12). Not released: S7 waits on privacy details, a restore rehearsal and a production check, and `0004` ships in a later deploy than the code.

| Slice | DB | API | Web | Mobile | Shared | Infra |
| --- | --- | --- | --- | --- | --- | --- |
| S0 cutover map | done | done | done | not needed | done | not needed |
| S1a approval-only admission, new academies default off, `cancelFor` (the owner override is removed, ADR 142) | done | done | not needed | not changed | not needed | not needed |
| S1b web payment readers follow the flag | not needed | done | done | not changed | not needed | not needed |
| S2 one form creates the gym and its first academy, resume without a duplicate | not needed | done | done | not changed | done | not needed |
| S3 setup list without plans or instructor, one academy opens directly | not needed | done | done | not changed | done | not needed |
| S4 optional features stay behind their flags (removed, ADR 142) | not needed | not needed | removed | not changed | not needed | not needed |
| S5 academy week, server smoke on dev | not needed | done | not needed | not changed | not needed | not needed |
| Hide 14 features after the manual check (ADR 142 addendum) | not needed | not needed | done | not changed | not needed | not needed |
| One academy, one set of screens: Students, Settings, redirects (ADR 142 addendum) | not needed | not needed | done | not changed | not needed | not needed |
| B1 dead code: procedures with no caller, knip leftovers | not needed | done | done | not changed | done | not needed |
| B2 dead code: multi-academy screens and their procedures | not needed | done | done | not changed | done | not needed |
| B3 dead code: public booking and `/book/<code>` | not needed | done | done | not changed | done | not needed |
| B4 dead code: referrals | done | done | done | not changed | done | not needed |
| B5 dead code: curriculum | done | done | done | done | done | not needed |
| B6 dead code: general spaces | not needed | done | done | done | done | not needed |
| B7 migration `0004_first_release_drops`: applied to dev; production in a later deploy | done | not needed | not needed | not needed | not needed | todo |
| Browser checks (S1b to S5) | — | — | skipped | not needed | — | — |
| S6 contracts and active docs | — | — | — | — | done | — |
| S7 pilot release checks | — | — | todo | not needed | — | todo |
| Erase requests (student asks, owner or manager erases), no "More branches", Privacy link, "gym" wording (ADR 145); `0006` applied to dev | done | done | done | not changed | not needed | not needed |
| Sign-up answers slice A: belt, health note, email opt-in, approval email (ADR 146); `0007` applied to dev 2026-09-27 | done | done | done | not changed | done | todo |
| Sign-up answers slice B: versioned agreement, required at join, acceptance recorded (ADR 146); in `0007`, applied to dev 2026-09-27 | done | done | done | not changed | done | todo |
| Desk check-in tablet: secret rotatable `/desk/<token>`, class then name, check-in with 10-second undo (ADR 150, S8b); `0010` not applied yet | done | done | done | not needed | done | todo |
| Mark all attendance: one button reviews up to 200 ended classes per press, oldest first, any age (ADR 153, O5); no migration | done | done | done | not needed | done | todo |
| File storage on R2 (ADR 152, plan `file-storage-plan.md`): `packages/storage`, `stored_file` + `0012` (applied to dev 2026-10-16), upload procedures, `/files` route, academy icon in Settings, sidebar and public pages (O6) | done | done | done | todo (avatar, F9) | done | todo |
| File storage: avatars on web Profile, Students, rosters, Coaches and desk (F8) | done | done | done | not changed | done | — |
| File storage: Expo avatar (F9), receipts behind the payment flag (F10, built by ADR 159) | done | done | done | done | done | — |
| Owner switch for membership payments: Settings turns `membership_enforced_at` on or off; owner setup screens show while off (ADR 154, FP5, FR2; Stripe slice 0); no migration | not needed | done | done | not changed | done | todo |
| Stripe step A: Payment Link on each plan price, Pay by card on web and app, manual confirmation (ADR 156, S9, O7); `0013_plan_payment_link` applied to dev 2026-10-26 | done | done | done | done | done | todo |
| Students choose their plan: Staff only switch, plan list and choose, banner states, card, cash with staff and note, bank with proof upload, View proof, Expo `/membership` screen (ADR 159, FA2, S9, S11, O7, FP8; student memberships slices 2 to 7); `0017_student_choice` applied to dev 2026-10-31 | done | done | done | done | done | todo |
| Ways to pay: `payment_method` list in Settings replaces bank details, students see each method (ADR 158, S9, FP8; student memberships slice 1); `0016_payment_method` applied to dev 2026-10-28 | done | done | done | done | done | todo |
| Stripe step B1: card payment webhook per gym, encrypted signing secret, automatic month confirmation, Card payments to check (ADR 157, S9, O7); `0014_stripe_hook` applied to dev 2026-10-28 | done | done | done | not needed | done | todo |
| Invite-only gym creation: `GYM_CREATOR_EMAILS` allowlist in Better Auth, Request a demo on landing and sign-in (ADR 149, FP10); no migration | not needed | done | done | not changed | done | todo |

**Design system reference page**

| Slice | Web | Shared | Mobile |
| --- | --- | --- | --- |
| Unlinked token, component, and pattern showcase at `/design-system` (removed in Linear step 6a) | removed | reused | not changed |
| Linear reference system and basic components at `/linear-ds` | done | not changed | not changed |

**Linear redesign, ADR 141: merged to `main` in PR #12 (`aac088d`)**

Closed. The Expo steps passed static gates only; nobody ran them on a device.

| Slice | Web | Shared | Mobile |
| --- | --- | --- | --- |
| Step 0: decisions and ADR | done | done | done |
| Step 1: tokens, Inter, radius, shadows | done | done | done |
| Step 2: shared components and new primitives | — | done | — |
| Step 3: app shell | done | — | — |
| Step 4: screens, nine groups | done | — | — |
| Step 5: Expo restyle (static gates only, no device run) | — | — | done |
| Step 6: clean up, lint guard, merge | done | done | done |

**Reception, ADR 139 (supersedes ADR 138): removed (ADR 142)**

Closed without release. ADR 142 removed the reception screens and procedures, and migration `0004_first_release_drops` drops `reception_link`.

| Slice | DB | API | Web | Mobile | Shared | Infra |
| --- | --- | --- | --- | --- | --- | --- |
| Permanent entrance link, storage and management | removed | removed | removed | not needed | not needed | not needed |
| Link exchange and staff handover | not needed | removed | removed | not needed | not needed | not needed |
| Name search, then the class already chosen | not needed | removed | removed | not needed | removed | not needed |
| Book before the hour, check in after | removed | removed | removed | not needed | removed | not needed |
| Existing walk-in form and automatic reset | removed | removed | removed | not needed | removed | not needed |
| Staff reception screen | not needed | removed | removed | not needed | removed | not needed |

**First academy fresh install, 2026-09-08**

The active release scope is in [first-release-plan.md](/Users/kuna/projects/matops/docs/first-release-plan.md) and [ADR 135](/Users/kuna/projects/matops/docs/issues/135-first-academy-fresh-install-contract.md). Built. ADR 142 now defines the release (the block at the top); privacy and restore checks still gate it.

| Slice                                     | DB   | API  | Web  | Mobile     | Shared | Infra      |
| ----------------------------------------- | ---- | ---- | ---- | ---------- | ------ | ---------- |
| S0 contract and removal map               | done | done | done | done       | done   | done       |
| S1 adult person identity                  | done | done | done | done       | done   | not needed |
| S2 staff-assigned membership evidence     | done | done | done | done       | done   | not needed |
| S3 saved notices (manual delivery removed, ADR 142) | done | done | done | not needed | done   | done       |
| S4 booking window (setting removed, ADR 142) and safe rebuild | done | done | done | done       | done   | done       |
| S5 hosted visitor booking (removed, ADR 142) | removed | removed | removed | not needed | removed | removed |
| S6 focused owner evidence                 | done | done | done | not needed | done   | not needed |
| S7 release surface cleanup                | done | done | done | done       | done   | done       |
| S8 fresh baseline and active docs         | done | done | done | done       | done   | done       |

The fresh baseline shipped as `0000_baseline`. Application jobs, student shopping, guardian access, announcements, broad Insights, student training statistics, and the external booking API are removed from the release.

**Superseded release records**

**Explicit attendance review, ADR 133**

Status: built with the existing editing limit. The new correction policy is approved but not implemented. Owners and managers may correct older attendance with a reason and history; instructors retain the current window. Product rules: O1 and O5. [Earlier decision](/Users/kuna/projects/matops/docs/issues/133-explicit-attendance-review.md).

| Slice                                     | DB  | API | Web | Mobile | Shared | Infra |
| ----------------------------------------- | --- | --- | --- | ------ | ------ | ----- |
| Saved review and changed-roster detection | wip | wip | wip | out    | wip    | n/a   |
| All past classes, filters and pagination  | wip | wip | wip | out    | wip    | n/a   |
| Dashboard review count and zero state     | wip | wip | wip | out    | wip    | n/a   |

- [x] Define explicit completion and the all-time review list.
- [x] Record the product rules and architecture decision.
- [x] Set historical correction permissions in the approved release plan.
- [ ] Implement the approved historical correction permissions and history.
- [x] Complete the review flow and inspect the final diff.
- [x] Run workspace lint and typecheck.
- [x] Apply the additive migration to dev and verify its schema.
- [ ] Run focused regression tests only when the user requests them.
- [ ] Check the workflow in a browser, including empty, partial, stale and historical classes.

Workspace typecheck passed 17/17 and lint passed 15/15. Migration 0068 is applied to dev, with 67/67 migration entries verified. Tests are written but not run. Browser acceptance remains open. The matrix stays wip until the remaining checks and policy decision are complete.

**Staff and student separation, ADR 132**

Status: implemented. Workspace typecheck passed 17/17 and lint passed 15/15. Tests written but not run under the user's session rule.

- [x] Separate student classification from staff role and approval status.
- [x] Student-only Members, staff lifecycle lists, inherited organization staff visibility.
- [x] Staff access in coverage standing, activation, booking review, and overdue cancellation.
- [x] Role badges for class attendance and explicit staff lifecycle controls.
- [x] Guard unnecessary assignments and provide a read-only billing review report.
- [x] Final workspace lint and typecheck.
- [ ] User-run regression tests and browser acceptance.

No migration. Existing billing records remain unchanged. Decision: [ADR 132](/Users/kuna/projects/matops/docs/issues/132-staff-roster-isolation.md).

# matops — Roadmap (live plan + scope matrix)

**Code implemented: student membership selection, release checks outstanding**

Workspace typecheck passes 17/17 and lint passes 15/15. Tests were written but have not run. The migration has not been applied. Browser control timed out.

Scope: SP1-SP7 in [the spec](/Users/kuna/projects/matops/docs/spec.md), [ADR 130](/Users/kuna/projects/matops/docs/issues/130-students-choose-a-membership.md).

| Slice                                        | DB   | API  | Web  | Mobile     |
| -------------------------------------------- | ---- | ---- | ---- | ---------- |
| Published plans and pending purchases        | done | done | done | out        |
| Transfer claim and staff confirmation        | done | done | done | out        |
| Pending browsing without booking or check-in | n/a  | done | done | shared API |

- [x] Define scope and approval behavior.
- [x] Block pending booking and self check-in while preserving reads and cancellation.
- [x] Finish purchase flow and static verification.
- [ ] Apply the migration to dev and verify its schema.
- [ ] Run focused regression tests when requested. Tests have not run in this session.
- [ ] Walk the student and staff flow in a browser. Browser control timed out.

Organization invitations, free trials, card processing and student plan replacement remain outside this release. Earlier release verification below does not verify this work.

---

**Built: the owner screens design pass (v7.8)**

Status: **built, not clicked through and the suites not run here**. Static gates green (`pnpm typecheck` 17/17 after every task). Presentation only: **no migration, no procedure, no query and no token changed**, so nothing below the web layer can regress. One behaviour change, specced in O4: ending a membership from the member detail now asks first, matching the person screen. Decisions: [ADR 140](/Users/kuna/projects/matops/docs/issues/140-the-owner-screens-design-pass.md).

| Slice                                    | DB  | API | Web  | Mob | Shared | Infra |
| ---------------------------------------- | --- | --- | ---- | --- | ------ | ----- |
| Branch dashboard: the rail, the honest queue | n/a | n/a | done | n/a | n/a | n/a |
| Gym overview: one state vocabulary       | n/a (removed, ADR 142) | n/a | done | n/a | n/a | n/a |
| Memberships: counts on the tabs          | n/a | n/a | done | n/a | n/a | n/a |
| Memberships grouped by job: To check, Months, Plans, Setup; days to pay form; router split (ADR 160) | n/a | done | done | n/a | n/a | n/a |
| Pay several months upfront: one rule per plan (percent or price per month from N months), months picker, Pay ahead, Record months, Discard (ADR 161, S9, O7); `0020_upfront` applied to dev 2026-11-01 | done | done | done | done | done | todo |
| Rolling membership periods from the start day, owner changes payment date and due date (ADR 163, FA4, S9, O7); `0021_rolling_periods` applied to dev 2026-11-15 | done | done | done | done | done | todo |
| Confirm a claim with start day and months, defaults from the claim, owner overrides (ADR 164, O7) | n/a | done | done | n/a | done | n/a |
| Record a payment with its Paid on day, keep every payment date change, show paid on, valid until and date changes (ADR 166, S9, O7); `0024_earlier_anchors` not applied yet | done | done | done | done | done | todo |
| The academy picks rolling or calendar months in Setup (ADR 167, S9, O7); `0025_period_mode` not applied yet | done | done | done | n/a | done | todo |
| Rolling periods by month or every N weeks, saved on each membership, week wording (ADR 168, S9, O7); `0026_period_weeks` not applied yet | done | done | done | done | done | todo |
| Payments live on Students: payment line, filters and summary on Members, Payments to check on Requests, Memberships becomes Plans (ADR 169, O1, O4, O7); no migration | n/a | done | done | n/a | done | n/a |
| Minimum periods on a plan: First payment row, picker and Record months start at the minimum, server refuses a first payment below it for students and managers while owners can override on Record/Confirm/Mark paid (ADR 170 + addendum, S9, O7); `0027_min_periods` not applied yet | done | done | done | done | done | todo |
| Automated payment reminder emails: hourly GitHub Actions cron → `POST /api/cron/payment-reminders` (`CRON_SECRET`), `expires_soon` (3 days before paid `validUntil` or unpaid `deadlineOn`) and `expired` (`deadlineOn === today`) via Resend during each academy's 09:00–09:59 local hour, deduplicated by `payment_reminder` (ADR 177, O7, §4); `0032_payment_reminders` not applied yet | done | done | — | — | done | done |
| Joining fee on a plan: optional owner-only joining fee on priced period plans, charged once to students with no prior confirmed membership, itemized breakdown on web and app, owner-only waiver on Record payment (ADR 176, S9, O7); `0031_joining_fee` not applied yet | done | done | done | done | done | todo |
| Class pack plans: Type on New plan, one payment from the day it is paid, admits until its end date, new pack after it ends (ADR 172, S9, O7); `0029_class_packs` not applied yet | done | done | done | done | done | todo |
| Members keep it until: a day on a plan, payments after the sale stop at it, the membership ends after it and the student chooses a new plan, end notice for students and staff (ADR 175, S9, O7); no migration | n/a | done | done | done | done | n/a |
| Plan sale dates: On sale row on a plan, students see and choose it only between the two days, Starts on and Sale ended on Plans, staff still assign it (ADR 174, S9, O7); `0030_plan_sale_dates` not applied yet | done | done | done | n/a | done | todo |
| Choose again after a used-up pack: an ended pack does not cover, the student sees the plan list and chooses a new plan, the old pack is ended and kept (ADR 173, S9, O7); no migration | n/a | done | done | done | done | n/a |
| Pack class count: each class uses one pack class, booking and desk check-in refused when used up or ended, students and staff see the classes left (ADR 172 addendum, S9, O7); no migration | n/a | done | done | done | done | n/a |
| Class limit per period: Classes row on a plan, booking and desk check-in refused at the limit, students see the count (ADR 171, S9, O7); `0028_class_limit` not applied yet | done | done | done | done | done | todo |
| People list: columns at 200 rows         | n/a (removed, ADR 142) | n/a | done | n/a | n/a | n/a |
| Person: the actions ranked               | n/a (removed, ADR 142) | n/a | done | n/a | n/a | n/a |
| Roster: the day's work before setup      | n/a | n/a | done | n/a | n/a | n/a |
| Schedule: three tabs, one screen         | n/a | n/a | done | n/a | n/a | n/a |
| Coaches: per-row pending state           | n/a | n/a | done | n/a | n/a | n/a |
| Both settings screens, matched           | n/a | n/a | done | n/a | n/a | n/a |
| Reception: one eyebrow, not three        | n/a (removed, ADR 142) | n/a | done | n/a | n/a | n/a |
| Referrals, Attendance, Class, Notices    | n/a (Referrals removed, ADR 142) | n/a | done | n/a | n/a | n/a |

Not done: nothing was opened in a browser, no suite was run here, settings section navigation, and whether `CountBadge` means attention or a plain total.

---

**Built: the manager runs every branch, and a plan change waits for the 1st (v7.7)**

Status: **built, not clicked through and the suites not run here**. Static gates green (`pnpm typecheck` 17/17, `pnpm lint` 15/15). **Tests were run** (2026-09-06, twice): the workspace suite is **green, 1611 tests across 130 files**. It had 25 failures on the baseline `b237f03`; this release fixed every one and introduced none. Migration `0065` is **applied to dev** (64 rows against 64 journal entries, checked 2026-09-06) and verified live: `end_month` nullable, the lifetime unique index replaced by the partial one on `(plan_id, user_id, start_month)`, `access_assignment_change` with its checks, six foreign keys and partial unique index, RLS on with all four `matops_app` grants, and all 15 existing assignments still open-ended. Product rules: MB1-MB8 in [spec.md](/Users/kuna/projects/matops/docs/spec.md). Decisions: [ADR 129](/Users/kuna/projects/matops/docs/issues/129-the-manager-runs-every-branch.md).

| Slice                                         | DB   | API  | Web  | Mob  | Shared | Infra |
| --------------------------------------------- | ---- | ---- | ---- | ---- | ------ | ----- |
| Manager capabilities at every branch          | n/a  | done | done | n/a  | done   | n/a   |
| Coverage as one workflow                      | n/a  | done | done | n/a  | n/a    | n/a   |
| Next-month plan replacement                   | done (removed, ADR 142) | done | done | done | done   | n/a   |
| Bookings needing review, never cancelled      | n/a  | done | done | n/a  | done   | n/a   |
| Gym and branch navigation together            | n/a (removed, ADR 142) | done | done | n/a  | done   | n/a   |
| People, Staff and person tasks in one screen  | n/a (removed, ADR 142) | done | done | n/a  | done   | n/a   |
| Daily work first on the overview and in setup | n/a (the overview removed, ADR 142) | done | done | n/a  | done   | n/a   |
| The mobile branch picker beside the schedule  | n/a  | n/a  | n/a  | done | n/a    | n/a   |

- [x] Write ADR 129 and carry it into the spec, the map, the changelog and this file.
- [x] Build the eight slices and hand the focused test commands over.
- [x] Run the focused suites and the whole workspace suite. Green, twice.
- [x] Apply `0065` to dev, then check the applied count against `_journal.json`.
- [ ] Walk the manual acceptance list: zero-branch setup, single-branch owner, multi-branch manager, branch instructor and student, plus the outstanding Expo device checklist. These stay human work.

A manager is no longer stopped at the organization: they run every live branch without a membership there, and the four destructive actions stay with owners. Membership coverage and plan changes become single workflows, and losing coverage stops meaning a cancelled booking.

**Built: finishing the organization pivot (v7.6)**

Status: **built, not clicked through and the suites not run here**. Static gates green (`pnpm typecheck` 17/17, `pnpm lint` 15/15). Migrations `0060` to `0064` are **applied to dev** (63 rows against 63 journal entries, checked 2026-09-04); two hand-run fills are outstanding, `2026-09-04-general-branches-backfill.sql` and `2026-09-04-paid-commitment.sql`. Product rules: FP1-FP10 in [spec.md](/Users/kuna/projects/matops/docs/spec.md). Decisions: [ADR 128](/Users/kuna/projects/matops/docs/issues/128-registration-creates-the-organization-only.md). Migrations start at `0060`; `0059` is reserved for the delayed `payment_settings.bank_details` drop and is not reused.

| Slice                                           | DB   | API  | Web  | Mob  | Shared | Infra |
| ----------------------------------------------- | ---- | ---- | ---- | ---- | ------ | ----- |
| Organization-only creation                      | done | done | done | n/a  | n/a    | n/a   |
| The zero-branch organization shell              | n/a (replaced by `/start` resume mode, ADR 142) | done | done | n/a  | n/a    | n/a   |
| First-branch creation and branch capabilities   | done | done | done | n/a  | n/a    | n/a   |
| The guided setup journey                        | n/a  | done | done | n/a  | done   | n/a   |
| Membership prices and price history             | done | done | done | done | done   | n/a   |
| Organization people and bulk migration          | n/a (removed, ADR 142) | done | done | n/a  | done   | n/a   |
| Organization manager permissions                | n/a  | done | done | n/a  | done   | n/a   |
| Legacy dues out of normal use                   | n/a  | done | done | n/a  | n/a    | n/a   |
| Type-aware branch surfaces                      | n/a (removed, ADR 142) | done | done | done | done   | n/a   |
| Product entry, commercial state and measurement | done (commercial state removed, ADR 142; measurement stays) | done | done | n/a  | done   | done  |

- [x] Write ADR 128 and carry it into the spec, the architecture doc, the map and this file.
- [x] Build the ten slices, one epic item per run, and hand the focused test commands over.
- [x] Apply `0060` and the migrations after it to dev in order, then check the applied count against `_journal.json`. Note that the file set skips `0051`, so a contiguous-run check reports a migration that never existed.
- [x] Run the focused suites. Run with the whole workspace suite in v7.7, which fixed the 25 failures v7.5 and v7.6 left behind.
- [ ] Run the two hand-run fills under `packages/db/scripts`.
- [ ] Walk the manual acceptance list: the BJJ-only journey, organization-only registration, BJJ plus a general space, denied actions per role, and the outstanding Expo device checklist. These stay human work.

Registration stops creating a mat, so an organization with no branch becomes a normal state rather than a failed write. Every new branch runs the shared membership gate from creation; legacy branch dues survive only to migrate and roll back the branches that predate the cutover.

**Built: the owner level (v7.5). The gym-level screens are removed, ADR 142.**

Status: **built**. Static gates green (`pnpm typecheck` 17/17, `pnpm lint` 15/15), suites green (**1441 tests across 118 files**: domain 658, api 565, db 179, validators 36, notifications 3), and migrations `0057` and `0058` applied to **dev** with the bank-details fill run there and a second run writing nothing. Two things are open: nobody has walked the pilot gym, and `0059` drops `payment_settings.bank_details` one deploy after this reaches production. Product rules: OD1-OD7 in [spec.md](/Users/kuna/projects/matops/docs/spec.md). Decisions: [ADR 127](/Users/kuna/projects/matops/docs/issues/127-the-owner-level.md). Migrations `0057` and `0058` add one column each; `0059` drops `payment_settings.bank_details` one deploy later. No feature flag: every slice is additive until the branch Payments screen retires, and that touches only branches an owner has switched on.

| Slice                                      | DB   | API  | Web  | Mob  | Shared | Infra |
| ------------------------------------------ | ---- | ---- | ---- | ---- | ------ | ----- |
| Organization shell                         | n/a (removed, ADR 142) | n/a  | done | n/a  | n/a    | n/a   |
| One bank account and organization Settings | done | done | done | done | n/a    | n/a   |
| The claim                                  | done | done | done | done | done   | n/a   |
| Activation and branch Payments retired     | n/a  | done | done | done | n/a    | done  |
| Staff across branches                      | n/a (removed, ADR 142) | done | done | n/a  | done   | n/a   |
| Announce to every branch                   | n/a (removed, ADR 135) | done | done | n/a  | done   | n/a   |

- [x] Settle the decisions with the owner: curriculum stays per branch, one bank account per organization, branch Payments retires at activation, activation becomes a procedure, logo upload and organization delete are out.
- [x] Write ADR 127 and the detailed plan.
- [x] Build slices 1 to 6 and hand the test commands over.
- [x] Apply `0057` and `0058` to dev, run the suites, flip these cells and the spec block to as-built.
- [ ] Walk the pilot organization on dev, then drop `payment_settings.bank_details` in a later deploy (`0059`).

**Built: general branches and shared memberships (v7.4). General branches removed, ADR 142.**

Status: **built and behind a flag**. `organization.general_branches_enabled` is off everywhere except the pilot, so no existing gym can open a general branch until somebody turns it on. **v7.6 changes that**: migration `0060` makes the column default true and the existing live organizations are filled by hand, because the membership and booking path this flag was waiting on is built (ADR 128). Migrations `0049`-`0056` are applied to **dev**, not production. Product rules: GB1-GB9 in [spec.md](/Users/kuna/projects/matops/docs/spec.md). Decisions: [ADR 126](/Users/kuna/projects/matops/docs/issues/126-a-branch-is-not-always-a-mat.md). One step is still open: the manual acceptance walkthrough (6.3) needs a person.

| Slice                                                          | DB   | API  | Web  | Mob  | Shared | Infra |
| -------------------------------------------------------------- | ---- | ---- | ---- | ---- | ------ | ----- |
| General entity creation and shared schedule                    | done (removed, ADR 142) | done | done | done | done   | n/a   |
| Organization plan catalog and entity member-profile assignment | done | done | done | n/a  | done   | n/a   |
| Manual monthly status, grace, warnings, and cancellation sweep | done | done | done | done | done   | done  |
| Membership eligibility and general-space booking               | done (general spaces removed, ADR 142) | done | done | done | done   | n/a   |
| Owner member directory and business overview                   | n/a (removed, ADR 142) | done | done | done | done   | n/a   |
| Access backfill, compatibility, and pilot checks               | done | n/a  | n/a  | n/a  | n/a    | done  |

- [x] Document organization-level creation, member-profile assignment, entity member lists, and owner reporting.
- [x] Confirm mid-month enrollment: seven days to pay from joining, then the first-of-month cycle.
- [x] Resolve timezone and non-payment cancellation details; record an implementation ADR. The calendar zone is the organization's, on `membership_policy`; grace covers unpaid renewal only; ADR 126.
- [x] Implement the slices. Every numbered step in the plan is ticked but 6.3.
- [ ] Verify the plan's acceptance checks. 25 of 36 lines have an automated test and one was checked live on dev; eight need a person, and one of those cannot be automated here at all, since two concurrent requests for the last place need a two-connection Postgres and the harness runs single-connection PGlite.

Manual paid/unpaid tracking is included. Payment processing and automatic collection remain excluded. Review legacy payment-gate compatibility before activating existing branches. Organization people totals must deduplicate members across entities.

> **How to use.** Build **top to bottom**. Each slice is vertical (DB → API → client) and ends shippable.
> Flip cells as you go: **`—`** not needed · **`todo`** · **`wip`** · **`done`**. Every flip to `done` must pass the [Definition of Done](delivery.md#4-definition-of-done-the-anti-drift-gate).
> Surfaces: **DB · API · Web · Mob · Sh(ared) · Inf(ra)**. Spec IDs trace up to [spec.md](spec.md); tickets to [map.md](map.md).

**Status (2026-09-28):** the first release is built: **one BJJ academy per gym** and **approval-only booking** ([ADR 142](issues/142-first-release-approval-only-booking.md), [first-release-plan.md](first-release-plan.md)). Drop-in link booking is built ([ADR 147](issues/147-drop-in-link-booking.md)). Static gates are green. The last full test run passed **1,168 tests** across `notifications`, `validators`, `domain`, `db` and `api` (2026-09-27). Migrations are `0000_baseline` to `0009_drop_in_link`; `0004` ships to production in a later deploy than the code that stopped using it. Tests live in `packages/db/test` (PGlite RLS), `packages/api/test` (real routers over PGlite, ADR [60](issues/60-backend-review-fixes.md)), `packages/domain/test` and `packages/validators/test`.

What is built: the identity join loop, the scheduling core with a 180-day horizon, booking and attendance with explicit review (ADR [133](issues/133-explicit-attendance-review.md)), class notices (a saved notice, one email batch through Resend, push and the app feed), drop-in leads with the rotatable public link at `/drop-in/<token>` (ADR 147), rank and notes, coach figures, student import and export, the student web and the Expo app (three tabs, no Scan), and the organization and entity model (ADR [124](issues/124-the-organization-owns-typed-entities.md)) with one academy per gym. The payment code (shared memberships, ADR 135) is built and switched off with no control to turn it on. Rows below marked **removed** are history: reception, public booking, referrals, curriculum, general spaces, the notifications page, the gym-level screens, the payment switch and `booking.bookFor` were removed by ADR 142; the wall-QR form at `/checkin/<id>`, the Expo Scan tab and deep link, and `dropIn.promote` were removed by ADR 147; scheduled jobs, announcements, insights and student statistics by ADR [135](issues/135-first-academy-fresh-install-contract.md).

**Not built yet:** **Phase 5** launch hardening (universal and App links: the app still uses a custom scheme; booking-count reconciliation; a **shared-store** rate limiter: the in-process one from ADR [76](issues/76-pilot-blockers.md) is per instance), **any scheduled job** (nothing runs on a timer: no dues reminders, and owners extend the calendar by hand), a second academy on the web, turning payment on from a screen, and **v1.3 R.2** the native home-screen widget (guide in [home-widget-implementation.md](home-widget-implementation.md)).

**Open operational items:** **`AUTH_SECRET` needs rotating** on the next deploy (the old auth error hook logged it — ADR 60); the mobile **Google browser→app session hand-off** still does not land ([mobile-google-login-handoff.md](mobile-google-login-handoff.md)); and every mobile wave since v1.8 is **static-gates-green only** — no simulator in this environment, so the checks in [mobile-device-test.md](mobile-device-test.md) are outstanding.

**Due now (a real academy is live in production):** confirm and publish the legal operator's identity and address on `/privacy` and rehearse backup and restore (first-release plan S7). The policy uses the existing support email; no legal/privacy environment variables are required. The runbook is [beta-launch-plan.md](beta-launch-plan.md).

> **Verified live on Neon.**
>
> - **Phase 1 exit test** — sign in (magic link) → **Start a gym** → active **owner** (RLS scope set) → create/rotate an invite link → a second user joins **pending, holding no academy role** → owner **approves** → role granted + active. "Never ownerless" blocks removing the sole owner; a student is `FORBIDDEN` from owner-only routes.
> - **Phase 2** — a Mon/Wed/Fri 18:00 Europe/Kyiv template **materialized 18 classes** over 6 weeks at 15:00 UTC (correct DST offset); re-run inserted **0** (idempotent); cursor advanced to now+42d. Template edits propagate: a content edit kept the rows + retitled; a timing edit regenerated Mon/Wed → Tue/Thu; one-off create + cancel worked.
> - Migrations `0000`–`0018` applied (19 rows in `drizzle.__drizzle_migrations`, checked 2026-08-19 — through the v1.9 referral schema); RLS leak tests (probe + `class_template` + `class` + `drop_in` + payments + rank/notes + **referrals**) green. `0017` verified live: `member_rank`/`rank_promotion`/`member_note` all have RLS enabled + their `*_isolation` policy + the standard `matops_app` grant. **`0019` (member index) and `0020` (identity-table grants) are not applied yet.**

---

## Phase order (why this sequence)

Each phase needs the one before it. Inside a phase, slices are ordered by dependency too.

```
0 Foundations   → the skeleton everything sits on (no product value, but load-bearing)
1 Identity      → the join loop: get people INTO an academy with the right access
2 Scheduling    → owners define the week; classes exist to book
3 Booking       → the student loop: book, cancel, check in, walk in
4 Notify+Polish → the app talks back; flawless states
5 Hardening     → safety nets + ship to production
```

Solo-builder note: 0.5 (auth) and 0.6 (CI) can run beside 0.2–0.4. Everything else is sequential.

---

## Live scope matrix

One row per slice. This is the single answer to _"what's left, on which surface?"_

| #     | Slice                                                                  | DB   | API  | Web  | Mob  | Sh   | Inf   |
| ----- | ---------------------------------------------------------------------- | ---- | ---- | ---- | ---- | ---- | ----- |
| **0** | **Foundations**                                                        |      |      |      |      |      |       |
| 0.1   | Monorepo scaffold (create-t3-turbo)                                    | —    | done | done | done | done | done  |
| 0.2   | DB package: Drizzle + Neon + migrate + seed                            | done | —    | —    | —    | —    | done  |
| 0.3   | Tenant seam: RLS role + per-req tx + `scopedDb` + leak test            | done | done | —    | —    | —    | done  |
| 0.4   | tRPC base + procedure tiers                                            | —    | done | —    | —    | done | —     |
| 0.5   | Better Auth (core + org + magic-link)                                  | done | done | done | done | done | —     |
| 0.6   | CI/CD + env + preview builds                                           | —    | —    | —    | —    | —    | done  |
| **1** | **Identity & tenancy**                                                 |      |      |      |      |      |       |
| 1.1   | Owner onboarding (create academy, magic link)                          | done | done | done | —    | done | —     |
| 1.2   | Invite links (per-role, create/rotate)                                 | done | done | done | —    | done | —     |
| 1.3   | Student self-join → pending (min fields, email req.)                   | done | done | —    | done | done | —     |
| 1.4   | Uniform approval gate + `enrolledProcedure`                            | —    | done | done | done | done | —     |
| 1.5   | Members (approve/remove/suspend, promote co-owner)                     | done | done | done | —    | —    | —     |
| 1.6   | Multi-academy switcher                                                 | —    | done | done | done | —    | —     |
| 1.7   | Numeric academy code join (mobile v1)                                  | done | done | done | done | done | —     |
| 1.8   | Social login — Google (web; mobile deferred)                           | —    | done | done | —    | done | done  |
| **2** | **Scheduling core**                                                    |      |      |      |      |      |       |
| 2.1   | Class templates CRUD (recurring)                                       | done | done | done | —    | done | —     |
| 2.2   | Materialization (lazy on save + heal on read; **no cron** — ADR 46/75) | done | done | —    | —    | —    | —     |
| 2.3   | Class instances (one-off + edit/cancel rules)                          | done | done | done | —    | done | —     |
| 2.4   | Schedule read (owner web + student mobile)                             | —    | done | done | done | done | —     |
| **3** | **Booking & attendance**                                               |      |      |      |      |      |       |
| 3.1   | Book / cancel (atomic write, soft capacity)                            | done | done | —    | done | done | —     |
| 3.2   | Provisional booking for pending (display tag)                          | —    | done | done | done | done | —     |
| 3.3   | Attendance marking (staff)                                             | done | done | done | —    | done | —     |
| 3.4   | QR self check-in (book + attend)                                       | done | done | —    | done | done | — (removed, ADR 147) |
| 3.5   | Public drop-in / lead form (rotatable link token, questions, rate limit) | done | done | done | —    | done | done (ADR 147) |
| 3.6   | Class-specific drop-in link and three-local-day visitor window         | —    | —    | done | —    | done | —     |
| 3.7   | Students share a class drop-in link (web; seven-day class link)        | —    | done | done | todo | done | —     |
| 3.8   | Drop-in sharer credit ("Brought by" on a lead, ADR 151)                | done | done | done | —    | done | —     |
| 3.9   | Academy page for visitors: owner text, two weeks of classes, Book into drop-in (ADR 165, S8c); `0022` applied to dev 2026-11-16, `0023` applied to dev 2026-11-16 | done | done | done | done (class link window) | done | —     |
| **4** | **Notifications & polish**                                             |      |      |      |      |      |       |
| 4.1   | `notifications` package (Expo Push + Resend)                           | done | done | —    | done | done | done  |
| 4.2   | Events (cancel, reminder, approval, class change)                      | done | done | —    | done | done | done¹ |
| 4.3   | Empty/error/soft-capacity states, design pass                          | —    | —    | done | done | done | —     |

¹ Reminder sweep + `/api/cron/remind` route ship in 4.2. **No `vercel.json` cron** (ADR 46), but since v3.5 a **daily GitHub Actions** tick drives the route (ADR 75): **dues** reminders fire, the **class** sweep is switched off (`leadMinutes: 0`) because the phone schedules those locally (ADR 54).
| **5** | **Launch hardening** | | | | | | |
| 5.1 | `booking_count` reconciliation cron | — | todo | — | — | — | todo |
| 5.2 | Observability + errors + rate-limit public routes | — | wip² | wip² | wip² | — | wip² |
| 5.3 | Production release (Vercel + Neon prod + EAS submit) | todo | — | todo | todo | — | todo |

² Sentry covers the **errors** half on the **web** only (ADR [72](issues/72-sentry-error-tracking.md)): all three Next runtimes plus source-map upload. **Rate limiting is untouched**, and the Expo app reports nothing.
| **v1.2** | **Personal & Insight** _(no new domain, no migration, no cron)_ | | | | | | |
| A.0 | `stats.ts` pure engine + tests (ADR 39) | — | — | — | — | done | — |
| B.1 | My Training stats (student, `stats.me`) (removed, ADR 135) | — | done | — | done | — | — |
| B.2 | Training tab + next-class card (`booking.mine`) | — | done | — | done | — | — |
| B.3 | Edit profile (name / phone) | — | done | — | done | done | — |
| C.1 | Gym insights + "who's drifting" (owner web) (insights removed, ADR 135; drifting stays) | — | done | done | — | — | — |
| C.2 | Tabbed member detail (attendance history) | — | done | done | — | — | — |
| **v1.3** | **Frictionless & Pay** _(payments = manual bank transfer; ADR 40)_ | | | | | | |
| F.1 | Today / next-class one-tap home card | — | — | — | done | — | — |
| F.2 | Mark-all-present (bulk attendance) | — | done | done | — | done | — |
| F.3 | Scannable venue QR — reconcile docs (already built) (the web poster is removed, ADR 142; `/checkin/<id>` stays) | — | — | done | — | — | — |
| P.1 | Dues + payment-claim schema & domain (ADR 40) (replaced by shared memberships, ADR 135) | done | — | — | — | done | — |
| P.2 | Owner: paid / overdue status on member list (O7) (replaced by shared memberships, ADR 135) | — | done | done | — | — | — |
| P.3 | Student pay: requisites + "I paid" + confirm (S9, O7) (replaced by shared memberships, ADR 135) | — | done | done | done | done | — |
| R.1 | Payment reminders (**scheduled daily** since v3.5 — ADR 75) (removed, ADR 135) | done | done | — | — | done | done |
| R.2 | Home-screen widget (S10, native) | — | — | — | todo | — | — |
| **v6.2** | **The public booking API and the drop-in lead path** _(ADR 115 - migrations `0037`-`0040`)_ (public booking removed, ADR 142; the lead path stays) | | | | | | |
| A.0 | `drop_in_visit` + the roster and attendee reads on it, `class_id` dropped (O5) | done | done | done | — | — | — |
| A.1 | Lead stages, source, the phone match at self-join, the pipeline and both queue items (O1, O4) | done | done | done | — | done | — |
| A.2 | `public_bookable` on template and class, copied at materialization, the owner checkbox (O3) (removed, ADR 142) | done | done | done | — | — | — |
| A.3 | The master switch, the publishable key and the origin allowlist (O6) (removed, ADR 142) | done | done | done | — | — | — |
| A.4 | `GET /academy` and `GET /classes`, the deny list enforced by the query (removed, ADR 142) | — | done | — | — | done | — |
| A.5 | `POST /bookings` and `DELETE /bookings/{token}`, on the in-process limiter (removed, ADR 142) | — | done | — | — | done | — |
| A.6 | The shared `/book/<code>` page, built on the public API, plus the link and QR (removed, ADR 142) | — | — | done | — | — | — |
| A.7 | Integrator docs (removed with the public API, ADR 142) | — | — | — | — | done | — |
| **v7.1** | **The web app fits a phone** _(ADR 123 - no migration)_ | | | | | | |
| B.8 | A 44px floor in `packages/ui` (button, input, select, menu), and `Select` stops zooming iOS | — | — | done | — | done | — |
| B.9 | The bottom bar caps at five tabs with a **More** menu; the phone header sheds its duplicates (O11) | — | — | done | — | done | — |
| **v7.0** | **The booking page groups by day and opens on three** _(no migration)_ (removed, ADR 142) | | | | | | |
| B.7 | `dayKey` / `groupByDay` take an optional zone; the picker groups and caps at 3 days (§4) | — | — | done | — | done | — |
| **v6.9** | **Ticking "Share this class publicly" reaches the classes** _(bug fix - no migration, one hand-run fill)_ (removed, ADR 142) | | | | | | |
| B.6 | `publicBookable` joins `templateContentChanged`, so a share-only edit propagates (O3) | — | — | — | — | done | done |
| **v6.8** | **The link is two taps away, from every screen** _(ADR 122 - no migration)_ (removed, ADR 142) | | | | | | |
| B.4 | `academy.shareLinks` (staff, three fields) + `invite.list` drops to staff (O4) | — | done | — | — | done | — |
| B.5 | The Share dialog in the shell: all three links, the two gates named, activation in place (O4) | — | — | done | — | done | — |
| **v6.7** | **The policy comes to the form, and the mat has a warning on it** _(ADR 121 - no migration)_ | | | | | | |
| B.3 | Privacy and the risk notice open in a dialog, one copy of the text, a required risk tick (§4, O6) | — | — | done | — | done | — |
| **v6.6** | **A form never goes dead** _(ADR 120 - no migration)_ | | | | | | |
| B.2 | The phone field stops eating input, and both public forms validate on submit (§4, O6) | — | — | done | — | done | — |
| **v6.5** | **One way to ask for a phone and an email** _(ADR 119 - migration `0041`)_ | | | | | | |
| B.6 | `packages/domain/src/phone.ts`: the country list, the zone map and E.164 | — | — | — | — | done | — |
| B.7 | `PhoneSchema` normalizes to E.164; the zone on the three public academy reads | done | done | — | — | done | — |
| B.8 | `PhoneField` + `EmailField`, and the eleven web fields that now use them | — | — | done | — | — | — |
| B.9 | `organization.country` + the Settings picker, over the time-zone guess (O6) | done | done | done | — | done | — |
| B.10 | The four Expo fields on the same two components (S1/S2/S7) | — | — | — | todo | — | — |
| **v6.4** | **The owner makes the account** _(ADR 118 - no migration)_ | | | | | | |
| B.2 | `canPromoteLead`: the consent and email gates on a promotion | — | — | — | — | done | — |
| B.3 | `resolveAccountByEmail` + `dropIn.setEmail` / `promote`, one `activateMember` shared with approve (O4) | done | done | — | — | done | — |
| B.4 | "Make them a member" on the lead, with the email confirmed in the dialog (O4) | — | — | done | — | — | — |
| B.5 | Email required on the wall-QR drop-in form (§4) | — | done | done | — | done | — |
| **v6.3** | **The visitor picks the class** _(ADR 117 - no migration)_ | | | | | | |
| B.0 | `visitorClassChoices`: the classes on now, and the ones to book instead | done | — | — | — | done | — |
| B.1 | The wall-QR form asks which class, and the submit re-checks the pick (§4) | — | done | done | — | done | — |
| **v6.1** | **A note on one run of a block** _(ADR 113 - migration `0036`)_ (removed, ADR 142) | | | | | | |
| C.11 | `curriculum_block.notes` + `setRunNote` + the run note on the plan and the class (O13) | done | done | done | done | done | — |
| **v6.0** | **Several blocks on one stretch of weeks** _(ADR 112 - migration `0035`)_ (removed, ADR 142) | | | | | | |
| C.10a | `curriculum_block.slot_id` + the plan grouped into slots + the column card (O13) | done | done | done | done | done | — |
| C.10b | Track delete detaches its classes, from the chip row (O13) | — | done | done | — | done | — |
| **v5.9** | **Many curriculums, one library** _(ADR 111 - migration `0034`)_ (removed, ADR 142) | | | | | | |
| C.9a | `curriculum_track` + the plan filtered by track + the chip row (O13) | done | done | done | — | done | — |
| C.9b | `class_template.curriculum_track_id` + the Curriculum picker + `forClass` through it (O13) | done | done | done | — | done | — |
| **v5.8** | **The theme on a class, with a student switch** _(ADR 110 - migration `0033`)_ (removed, ADR 142) | | | | | | |
| C.1b | The block's theme on the class + the owner's student switch (O13, S5) | done | done | done | done | done | — |
| **v5.7** | **The running block is editable** _(ADR 109 - no migration)_ (removed, ADR 142) | | | | | | |
| C.1g | One editable floor: settled is the only frozen state (O13) | done | done | done | — | done | — |
| **v5.6** | **The curriculum week starts on Monday** _(ADR 108 - migration `0032`)_ (removed, ADR 142) | | | | | | |
| C.1f | Monday-aligned rows and placements + the curriculum UI polish pass (O13) | done | done | done | — | done | — |
| **v5.5** | **Block categories** _(ADR 107 - migration `0031`)_ (removed, ADR 142) | | | | | | |
| C.1e | `category` on the block + collapsible groups in the library (O13) | done | done | done | — | done | — |
| **v5.4** | **The timeline is a run of weeks** _(ADR 106 - one screen, no migration, no procedure)_ (removed, ADR 142) | | | | | | |
| C.1d | Blank week canvas + pointer drag, resize and reorder (O13) | — | — | done | — | — | — |
| **v5.3** | **A block library and a drop-target timeline** _(ADR 105 - migrations `0029`, `0030`)_ (removed, ADR 142) | | | | | | |
| C.1c | `curriculum_block_template` library + placement split + drag and drop (O13) | done | done | done | — | done | — |
| **v5.2** | **Curriculum blocks as a timeline** _(un-parks the curriculum planner; ADR 104 - migration `0028`)_ (removed, ADR 142) | | | | | | |
| C.1 | `curriculum_block` + RLS + the `rippleFrom` sequence rule (O13) | done | done | done | — | done | — |
| C.1b | The block theme on the class detail modal (O2 / O5) | — | todo | todo | — | — | — |
| C.2 | The taught line on a class (`class.taught`) | todo | todo | todo | — | todo | — |
| **v1.4** | **Rank & Notes** _(un-parks belts/rank; ADR 41)_ | | | | | | |
| G.1 | Rank + notes schema & `rank.ts` engine (ADR 41) | done | — | — | — | done | — |
| G.2 | Owner: set + promote rank per discipline, history (O4) | — | done | done | — | done | — |
| G.3 | Student: view ranks + promotion timeline (S7) | — | done | — | done | — | — |
| G.4 | Staff-private notes on a member (O4) | — | done | done | — | — | — |
| **v1.8** | **Mobile ease-of-use** _(IA + core-flow friction; no domain / migration / back-end; ADR 45)_ | | | | | | |
| M.1 | Inline booking on schedule row (shared `useBookClass`) | — | — | — | done | — | — |
| M.2 | De-dupe class tabs (Training → My classes) | — | — | — | done | — | — |
| M.3 | Overdue warning header (S11) | — | — | — | done | — | — |
| M.4 | QR walk-in = book+attend; remove Check-in tab (S8) | — | — | done | done | — | — |
| M.5 | Split Settings from Profile (S12) | — | — | — | done | — | — |
| M.6 | Booking toast + sticky S5 CTA | — | — | — | done | — | — |
| M.7 | Dark-theme warmth (mobile-only override) | — | — | — | done² | — | — |
| **v3.0** | **In-app QR scan** _(Scan tab + OS scanner; no migration, no router change; ADR 70)_ | | | | | | |
| X.1 | Scan tab (tabs 3 → 4, S8) | — | — | — | done | — | — |
| X.2 | OS scanner via `expo-camera` `launchScanner` | — | — | — | done² | — | — |
| X.3 | `parseCheckInLink` pure parser + tests | — | — | — | — | done | — |
| **v2.0** | **Mobile Wave A** _(student app: kept promises + freshness; ADR 54)_ | | | | | | |
| N.1 | Local class reminders on book/cancel (S12) | — | — | — | done³ | — | — |
| N.2 | Foreground refetch + pull to refresh on the tab screens | — | — | — | done³ | — | — |
| N.3 | Rolling week window on the schedule (S4) | — | — | — | done | — | — |
| N.4 | Instructor name on the schedule row (S4) | — | done | — | done | — | — |
| N.5 | Who's in the class, privacy-gated (S5) | — | done | — | done | done | — |
| **v1.9** | **Internal Referrals** _(staff attribution + reporting; ADR 52)_ (removed, ADR 142) | | | | | | |
| J.1 | Referral schema, RLS, audit + pure rules | done | — | — | — | done | — |
| J.2 | Staff dashboard/assign + owner correct/history router | — | done | — | — | done | — |
| J.3 | Responsive O9 referrals ledger + role-aware navigation | — | — | done | — | — | — |
| J.4 | Referral-rich demo seed + marker-safe cleanup | done | — | — | — | — | — |
| J.5 | Referrer-first O9 rewrite, one write dialog (ADR 56) | — | — | done | — | — | — |
| **v2.2** | **Student onboarding funnel** _(join at the gym, land somewhere real; ADR 57)_ | | | | | | |
| E.1 | Join-link QR + shared printable poster (O6) | — | — | done | — | — | — |
| E.2 | One-step join form, email hop last (S2) | — | done | done | — | — | — |
| E.3 | Student web: schedule + book / cancel (S4, S5) | — | — | done | — | — | — |
| E.4 | Student install-to-home-screen card (O8, S4) | — | — | done | — | — | — |
| **v2.3** | **Backend review fixes** _(API test seam + review findings; ADR 60)_ | | | | | | |
| Q.1 | `packages/api` test seam, one `ctx.baseDb` handle | — | done | — | — | done | — |
| Q.2 | Critical fixes: secret in logs, hard-delete, email fan-out | — | done | — | — | — | done |
| Q.3 | Defect sweep + migrations `0019` / `0020` | done | done | — | — | — | — |
| Q.4 | Dead-payload deletion, one `requireMember`, domain unions | — | done | done | — | done | — |
| **v2.4** | **Frontend review fixes** _(no new feature; ADR 59)_ | | | | | | |
| V.1 | Join link prefills, never joins (S2, ADR 59) | — | done | done | — | — | — |
| V.2 | Dues form matches the plan by id, not by name (O7) | — | done | done | — | — | — |
| V.3 | Keyed class roster + one class invalidation per close (O5) | — | — | done | — | — | — |
| V.4 | Frontend copies of domain rules replaced by imports | — | — | done | done | done | — |
| V.5 | Mobile cache cleared on sign-out / verify; shared cancel | — | — | — | done | — | — |
| V.6 | Addressable member tabs, grid now-line, a11y on Tabs / Stat | — | — | done | — | — | — |
| **v2.5** | **Coach workload & coverage** _(O10; attribution first, then the numbers; ADR 62)_ | | | | | | |
| K.0 | `coach.ts` pure engine + `local-date.ts` extraction + tests | — | — | — | — | done | — |
| K.1 | Coach picker on template + one-off forms, `requireInstructor` | — | done | done | — | done | — |
| K.2 | `class.setInstructor` cover night + no-notify-for-past guard | — | done | done | — | done | — |
| K.3 | `stats.coaches` / `stats.coach` + router tests | — | done | — | — | done | — |
| K.4 | O10 Coaches screen + staff nav item | — | — | done | — | — | — |
| K.5 | O1 unmarked-classes nudge | — | — | — | — | — | — |
| **v2.6** | **Settings splits by job** _(web IA only; ADR 63)_ | | | | | | |
| L.1 | Staff + instructor link → Coaches; student link → Members; poster → leads tab; bank details → Payments tab | — | — | done | — | — | — |
| **v2.7** | **The instructor link grants the instructor role** _(O4 / O6 / O10; ADR 64)_ | | | | | | |
| M.1 | Newest link wins on a pending row; active row untouched; honest join toast | done | done | done | — | — | — |
| M.2 | `isPendingCoach` splits the Members queue, the Coaches queue and the two O1 counts | — | — | done | — | done | — |
| M.3 | Instructor invite and approval flow; roles stay read-only after approval | — | done | done | — | — | — |
| **v2.8** | **A web Profile** _(O11; sidebar-footer route, ADR 67)_ | | | | | | |
| T.1 | `/profile` screen: name + phone edit, academy standing, appearance, sign out | — | — | done | — | — | — |
| T.2 | Sidebar footer + mobile top-bar avatar link; `academy.current` gains `joinedAt` | done | done | done | — | — | — |
| **v2.9** | **Academy time zone, address, and delete** _(O6 / O3 / S2 / S7; ADR 68)_ | | | | | | |
| N.0 | `academy-settings.ts` pure rules (zone validity, drift, map URL, delete phrase) + tests | — | — | — | — | done | — |
| N.1 | Migration `0021` (`time_zone` / `address` / `deleted_at` on `organization`) + settings helpers | done | — | — | — | — | done |
| N.2 | `academy.settings` / `updateSettings`; `academyTimeZone` reads the setting first | — | done | done | — | — | — |
| N.3 | Template form inherits the academy zone, offers a one-click move | — | — | done | — | — | — |
| N.4 | Address on mobile Profile + both join confirm steps | — | done | done | done | — | — |
| N.5 | `academy.remove` soft delete + typed phrase; seven soft-delete filters + router tests | done | done | done | — | done | — |
| N.6 | `ownerIdentityProcedure` tier (no tenant tx) + `exec` on the three singleton readers | — | done | — | — | — | — |
| **v3.3** | **Web shell seams** _(refactor; ADR 74)_ | | | | | | |
| Q.1 | `useAcademy()` context: 13 screens stop refetching and re-branching `academy.current` | — | — | done | — | — | — |
| Q.2 | `use-booking.ts`: one book/cancel pair, one invalidation set, for all three screens | — | — | done | — | — | — |
| Q.3 | `routes.ts` access table: the sidebar and the shell read the same rule; `NoAccessState` | — | — | done | — | done | — |
| Q.4 | `~/lib/format.ts`: 24 scattered `Intl.DateTimeFormat` become 12 named ones | — | — | done | — | — | — |
| Q.5 | `dayKey` / `groupByDay` / `PAYMENT_STATUS_LABEL` move to `@matops/domain` + tests | — | — | done | done | done | — |
| **v3.7** | **The notification center** _(S13 / O12 / §4; ADR 77 — migrations `0023`, `0024`)_ | | | | | | |
| T.1 | Migration `0023`: `notification`, RLS policy, `insertNotifications` | done | — | — | — | done | — |
| T.2 | `deliver()` writes the inbox row first; `notification` router (`list` / `unreadCount` / `markAllRead`) | done | done | — | — | — | — |
| T.3 | `/notifications` screen: feed by day, unread dots, mark-read on open, nav badge (removed, ADR 142) | — | — | done | — | — | — |
| T.4 | `announce` + `audienceCounts` (owner); compose box with the audience picker (removed, ADR 135) | — | done | done | — | done | — |
| T.5 | _(dropped in v3.8: no gym message is emailed, so there is no email preference)_ | — | — | — | — | — | — |
| T.6 | The feed on the phone: a header bell with a red dot, `notifications` pushed over the tabs (the web bell is removed, ADR 142; the app feed stays) | — | — | done | — | — | — |
| T.7 | One `AppHeader` on the phone, matching the web mobile bar; the web's bell + settings glyphs replace the emoji | — | — | done | — | — | — |
| **v3.10** | **The membership gate** _(S9 / S11 / O7 / §4; ADR 82 — migration `0025`)_ (replaced by shared memberships, ADR 135; the payment flag is off, ADR 142) | | | | | | |
| G.1 | `bookingAccess` / `bookingAccessMessage` / `firstDueAt` pure clock + tests | — | — | — | — | done | — |
| G.2 | Migration `0025`: `grace_days` + `enforced_at` on `payment_settings`; `Membership` gains `memberId` / `joinedAt` | done | done | — | — | — | — |
| G.3 | `booking.book` guard; `planOptions` / `choosePlan` / `updateBookingGate`; approval auto-assigns a single plan; router tests | — | done | — | — | — | — |
| G.4 | O6 **Booking rule** card (switch + grace days); roster `access` + "booking locked" tag | — | done | done | — | — | — |
| G.5 | Web student: strip states, plan chooser on `/payments`, book CTAs disable while locked | — | — | done | — | — | — |
| G.6 | Phone: strip states, S9 plan pick, a locked book tap explains itself | — | — | — | done | — | — |
| **v3.9** | **Loading states** _(§3 states line; ADR 80 — both clients, no migration, no procedure)_ | | | | | | |
| L.1 | `mat-loader.tsx`: the basketweave mark weaving itself, with a 180ms anti-flash delay | — | — | done | — | — | — |
| L.2 | `skeletons.tsx`: one vocabulary cut from the real shapes, replacing `SkeletonRows` at 32 call sites | — | — | done | — | — | — |
| L.3 | Twelve route `loading.tsx` files, each rendering the same skeleton its screen renders | — | — | done | — | — | — |
| L.4 | The boot and the academy gate draw the loader, not a skeleton of a layout that may not arrive | — | — | done | — | — | — |
| L.5 | The phone's `Loading` gate becomes the mat loader, drawn with positioned Views + the native driver | — | — | — | done | — | — |
| L.6 | `components/skeletons.tsx`: the same shapes for the week, my classes, the feed, class detail, dues, rank, check-in | — | — | — | done | — | — |
| L.7 | `InlineLoading` retired — its last caller duplicated the button's own spinner | — | — | — | done | — | — |
| **v3.4** | **Member CSV export** _(O4; browser-side, no migration, no router change)_ | | | | | | |
| U.1 | `membersCsv` / `membersCsvFilename` in `@matops/domain` (+ tests, formula-injection guard) | — | — | — | — | done | — |
| U.2 | Members tab **Export CSV** over the filtered roster (replaced by Export data, ADR 142) | — | — | done | — | — | — |
| **v3.6** | **Pilot blockers** _(O1 / O4 / §4; ADR 76 — no migration, no new dependency)_ | | | | | | |
| B.1 | Sentry sampling capped for the free plan: no traces, no logs, replay on error only | — | — | — | — | — | done |
| B.2 | The class horizon: `healHorizon` (ADR 76) → daily sweep (ADR 78) → the owner's **Rebuild schedule** button, 6 months (ADR 79) | — | done | — | — | — | — |
| B.3 | `rate-limit.ts` + `rateLimited()` on the three public procedures; Better Auth `rateLimit` block | — | done | — | — | — | done |
| B.4 | Public `/privacy` page (placeholders visible) + links from the drop-in and join forms | — | — | done | — | — | — |
| B.5 | `FeedbackLink` (sidebar footer + Profile) and the first-run checklist on an empty dashboard | — | — | done | — | — | — |
| B.6 | Approve / decline / roster / history move to `staffProcedure`; `dues: null` for a non-owner | — | done | done | — | — | — |
| B.7 | `/members` becomes a staff route; four owner-only blocks grow their own `isOwner` gate | — | — | done | — | — | — |
| **v3.5** | **A daily cron, off the host** _(ADR 75; no migration, no domain change)_ (removed, ADR 135) | | | | | | |
| C.1 | `.github/workflows/cron.yml` — daily 09:00 Lisbon, dues sweep, `CRON_SECRET` bearer | — | — | — | — | — | done |
| C.2 | `/api/cron/remind` sends **dues only** (`leadMinutes: 0` empties the class claim) | — | done | — | — | — | — |
| **v3.1** | **A pinned map link for the academy** _(O6 / S7; ADR 71)_ | | | | | | |
| P.1 | Migration `0022` (`map_url` on `organization`) + `MapUrlSchema` host allowlist | done | — | — | — | done | done |
| P.2 | `academyMapUrl(address, mapUrl)` prefers the pin; `academy.current` returns `mapUrl` | — | done | — | — | done | — |
| P.3 | Settings card: map-link input + live **Check the pin ↗** preview, gated on an address | — | — | done | — | — | — |
| P.4 | Mobile Profile opens the pin, or the phone's own map app on the address | — | — | — | done | — | — |
| **v2.10** | **Referrals go owner-only** _(O9 / O1; ADR 69)_ (removed, ADR 142) | | | | | | |
| R.1 | `referral.dashboard` / `assign` move to `ownerProcedure`; nav item hidden for instructors | — | done | done | — | — | — |
| R.2 | Instructor-only branches deleted from the screen (locked chips, owner-only hints, `isOwner`) | — | — | done | — | — | — |
| R.3 | `stats.gym` returns owner-only `newMembers` (null for an instructor) instead of two always-on fields | — | done | done | — | — | — |
| R.4 | Tier tests: referrals refused to an instructor, `newMembers` null on their insights | — | done | — | — | — | — |

² Static gates green; the QR deep-link round-trip, overdue strip, toast, dark-warmth tweak, and the v3.0 in-app scan want a **real-device pass** (no simulator in the build env, and a camera never works in one) — flagged in ADR 45 and ADR 70.

³ Static gates green. The reminder actually firing, the notification permission prompt, and the pull gesture want a **device pass** — flagged in ADR 54.

---

## Slice detail

Only the non-obvious tasks + spec/ticket refs are listed. Fill tasks into checkboxes as you start each slice.

### Phase 0 — Foundations

**Exit test:** web _and_ mobile each make one authenticated, tenant-scoped tRPC call end to end.

- **0.1 Monorepo scaffold** — `create-t3-turbo` layout: `apps/{nextjs,expo}` + `packages/{api,db,auth,validators,domain,ui}` + `tooling/*`. Turborepo + pnpm. Refs: tickets 07, 01.
- **0.2 DB package** — Drizzle, `pg` driver on Neon **`-pooler`** endpoint, drizzle-kit migrations, dev seed script, one `_health` table. Refs: tickets 03, 21.
- **0.3 Tenant seam** — non-BYPASSRLS role; RLS policy `USING (academy_id = current_setting('app.academy_id'))` (**text**, no `::uuid`); per-request transaction sets `set_config('app.academy_id', id, true)`; `scopedDb` helper; **leak test** as permanent regression net. Refs: tickets 12, 05, 21.
- **0.4 tRPC base + tiers** — `publicProcedure` · `enrolledProcedure` (pending) · `memberProcedure` · `staffProcedure` · `ownerProcedure`. One `ping` reads under RLS. Refs: tickets 01, 20, 23.
- **0.5 Better Auth** — core (user/session/account) + Organization plugin (org=academy, member, invitation) + **magic-link** plugin; Drizzle adapter; Expo secure-store sessions; `phone` additionalField on member/user. Refs: tickets 02, 14, 26.
- **0.6 CI/CD** — typecheck + lint + `migrate --check` in CI; Vercel preview; EAS dev build; env/secrets convention. Refs: tickets 06, 15; roadmap "not yet specified" (CI/testing).

### Phase 1 — Identity & tenancy

**Exit test:** a student joins from a link, lands view-only; owner approves; role is granted; both see it.

- **1.1 Owner onboarding** — magic-link sign-in → create academy → immediately **active owner**. Seamless (session-12 decision). Spec: owner onboarding, O4.
- **1.2 Invite links** — per-role, owner-managed, create/rotate. The link carries the intended role but grants nothing until approval. Spec: O6; ticket 20.
- **1.3 Student self-join** — preselected academy · social or email+magic-link · minimal fields (name, surname, phone, **email required**) → `member status=pending`, **no role**. Spec: S1, S2; ticket 26.
- **1.4 Uniform approval gate** — pending = view-only for **students and coaches** (browse + provisional book + check-in, no attendee names, no tools). Owner approval → grant role + `status=active`. `enrolledProcedure` guards pending capability. Spec: S3; tickets 20, 23, 14.
- **1.5 Members** — approve / remove / suspend; **promote a member to co-owner** (never ownerless); pending rows show **visit-count nudge**; removal keeps history + revokes access. Spec: §4 edge rules.
- **1.6 Multi-academy switcher** — `activeOrganizationId` drives RLS scope; switcher shown only if 2+; join 2nd via another link. Spec: ticket 18.
- **1.7 Numeric academy code join (mobile v1)** — every academy gets a plain 6-digit `public_code` (migration `0010`, assigned by the auth hook). Owner shares the number; the student types it in the Expo app → `academy.findByCode` → `membership.joinByCode` → pending **student** (role fixed). Replaces the deep link on mobile v1; invite links + the `join/[token]` route stay for the web + next iteration. Spec: S2, O4; ticket [32](issues/32-academy-code-join.md).
- **1.8 Social login — Google** — the "social login" half of S1. One server switch (`socialProviders.google`, fed by optional `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`) enables **Continue with Google** on both clients + **account linking** (`trustedProviders: ["google"]`, one identity per email). No migration (reuses the `account` table); no change to tenancy — a Google user has no academy membership, so it lands on the same join gate. Missing creds → provider not registered (magic-link only). **Status:** **Web = done** (server-side verified). **Mob = deferred (2026-07-21)** — mobile ships **magic-link only**; the Google button was removed from the Expo sign-in. Source analysis showed the server side is fine (the deep link does carry `?cookie=`); the break is the iOS `ASWebAuthenticationSession` return, whose reliable fix is the native idToken flow (iOS OAuth client + native module + rebuild) — out of scope now, revisit with Phase-5 native work. **Inf = wip** — dev redirect URI registered; prod URI + the full diagnosis are in ADR 35 + `docs/mobile-google-login-handoff.md`. Spec: S1; ADR [35](issues/35-social-login-google.md), [36](issues/36-mobile-ui-explicit-styles.md) (mobile UI + `dev:ios` fix).

> **Shipped: mobile pass (Mob cells 1.3/1.4/1.6/2.4).** The Expo student app was built as one pass after Phase 2 (the pending student's home is the schedule S4 — Phase 2 — so a mobile-only pass would have landed on an empty home). Delivered slice by slice (M0–M5, see [CHANGELOG](../CHANGELOG.md)): (a) auth-gated student shell + the `post` demo retired (router + table dropped, migration `0009`), (b) magic-link sign-in with a `matops://` deep-link return, (c) `app/join/[token].tsx` (RN twin of the web join flow) + in-app paste + sign-in-first with the token preserved, (d) pending banner (S3), (e) schedule (S4) + read-only class detail (S5, new `class.get`), (f) profile + switcher (S7). **Deep links = custom scheme now** (`matops://join/<code>`); **universal links / AASA + Android assetlinks + EAS submit are deferred to a Phase 5 launch-infra task** (need Apple/Google/EAS accounts + a hosted domain) — ADR [31](issues/31-deep-link-approach.md). Verified by the static gates + code review; device-only checks (incl. the slice-1.7 code-join flow) live in the [mobile device-test checklist](mobile-device-test.md) (no simulator in the build env).

### Phase 2 — Scheduling core

**Exit test:** owner defines a recurring week; concrete classes appear; both clients read the schedule.

- **2.1 Class templates** — recurring weekly definition (days, local start minutes, duration, tz, capacity, discipline). Staff CRUD. Refs: ticket 08.
- **2.2 Materialization** — lazy on template write (fills the **6-week horizon** on each save); idempotent via `generated_until` + `UNIQUE(template_id, starts_at)`. Horizon is **180 days** (ADR 79). Nothing fills it automatically: a template save fills six months, and the owner's **Rebuild schedule** button (`rebuildSchedule` + the pure `staleClassIds`) throws the forward schedule away and regenerates it from the active templates. The cross-academy sweep (`runMaterializationSweep`, LIMIT + time budget, service role outside the seam, injectable `exec`) stays a tested, callable, **unscheduled** seam. The schedule read does not materialize. Refs: ticket 16, ADR 46, 75, 78, 79.
- **2.3 Class instances** — one-off create (templateId null) + edit/cancel. Edit rules: **notify booked students** on time/instructor change; capacity cut below bookings allowed (soft); **template edits hit future non-cancelled instances only**; delete = soft-delete, keep bookings. `status = scheduled|cancelled` (no "completed"). Refs: spec §4; tickets 19, 08.
- **2.4 Schedule read** — owner web (full) + student mobile (**own academy only**, can't see other academies). Refs: spec S-schedule. **As built (web-first):** owner web read = `class.week` (staff, shipped in 2.3); student read = `class.mine` on `enrolledProcedure` (pending may browse, RLS-scoped to own academy). Student-lens API ready (`isStudentLensMembership` + `academy.listMineStudent`). **Mob** (the Expo student schedule screen) stays `todo` — it lands in the deferred mobile pass, which is now unblocked.

### Phase 3 — Booking & attendance

**Exit test:** student books/cancels (≤3 taps) + checks in via QR; walk-in via public form; staff sees attendance.

- **3.1 Book / cancel** — **DONE.** New `class_participation` table (migration `0011` + RLS) + `booking` router (`book`/`cancel` on `enrolledProcedure`). Atomic conditional `UPDATE` increments `booking_count` (capacity guard **dropped** in v1); `UNIQUE(class_id, student_id)` stops double-book; re-book = ON CONFLICT flips cancelled→booked; cancel decrements floored. **Confirmed-only count:** an approved member's booking counts; a **pending** member's is `provisional` — recorded + tagged "pending approval", never counted. **Soft capacity:** never blocked; at/over shows red "22/20 · may be busy" + confirm (mobile S5). `class.get`/`class.mine` now return the caller's `myBooking`. Pure rules `bookingTier`/`canBook`/`capacityDisplay` in `@matops/domain`. Refs: tickets 13, 22.
- **3.2 Provisional booking** — **DONE.** The provisional _tier_ + the student-side "pending approval" tag shipped with 3.1; 3.2 added the **owner-side** view: `class.week` returns a `pendingCount` (provisional-only subquery) and the web schedule shows "N/cap · +M pending". Refs: tickets 22, 23.
- **3.3 Attendance** — **DONE.** Migration `0012` adds the attendance axis to `class_participation` (`attendance_status` + `attended_at`/`marked_by`) and a `none` booking value for walk-ins. New `attendance` router (`staffProcedure`: `list`/`mark`/`addWalkIn`/`members`) + the O5 web screen (pick a class in the 14-day backfill window → mark present/absent → add a walk-in). Walk-in = booking `none` + attendance `present`, never counted. Members `visitCount` ("attended N×") now real. Pure rules `canMarkAttendance`/`attendanceCounts`. Refs: ticket 08, spec O5.
- **3.4 QR self check-in** — **DONE.** New `checkin` router (`enrolledProcedure`: `today`/`checkIn`). Check-in = **book + attend** in one (soft cap — present even if full; pending → provisional). `resolveCheckInClass` (pure, server-side) picks the current/next class; mobile S8 `checkin` screen confirms + checks in. **No camera in v1** (D3): uses the active academy; the physical QR routes no-app visitors to 3.5. Refs: ticket 24; spec S8/§4.
- **3.5 Public drop-in form** — **DONE.** New `drop_in` table (migration `0013` + owner-read RLS). The `dropIn` router's `submit` + `academyInfo` are the **first public (unauthenticated) procedures** — an enumerated tenant-seam exception (writes on the trusted base connection). Public web page `/checkin/[academyId]` (name, surname, phone, email — **required** since v6.4, ADR 118 — and **required consent**), **dedupe by phone** (one lead + visit count), resolves today's class server-side (else general lead). Owner O4 leads section + O6 venue-link poster. Refs: ticket 25; spec §4. _(Follow-up resolved (v1.3 F.3): the O6 poster renders a scannable QR image via `qrcode.react` — `venue-checkin.tsx`.)_

### Phase 4 — Notifications & polish

**Exit test:** every v1 event fires on the right channel; empty/error states are flawless.

- **4.1 notifications package** — **DONE.** Thin `packages/notifications` = pure transport (`sendPush` batched Expo Push + `sendEmail` Resend, serverless HTTPS, never throws, no DB dep). Message text = pure builders in `@matops/domain/notify.ts` (+13 tests); resolution lives in the API layer (ADR **34**). Push tokens stored **outside the tenant seam** — `push_token` (migration `0014`, keyed by `user.id`, no `academy_id`/RLS); `pushToken.register`/`unregister` on `protectedProcedure`; mobile registers on sign-in via `expo-notifications` (`utils/push.ts` + `push-sync.tsx`). Refs: tickets 17, 34.
- **4.2 Events** — **DONE (bar the reminder schedule).** The three `TODO(phase 4)` hooks are wired: class cancelled (**push**), class time/instructor change (**push**), membership approved (**push**) — via `packages/api/src/notify.ts`, awaited but error-swallowed so a send never fails the mutation. Class-reminder **sweep** (`claimDueReminderClasses`, atomic `reminder_sent_at` claim in `0014`) + `runReminderSweep` + the protected `/api/cron/remind` route ship now. The route is scheduled daily since v3.5 (ADR 75) but for **dues only** — the class half is switched off, since the phone schedules those on the device (ADR 54) and a daily tick would reach only the classes inside the 2h window. Mobile: tap-to-navigate handler. Refs: tickets 17, 34; spec §4.
- **4.3 States + design pass** — **DONE.** A shared **state system** on both clients — `SkeletonRows` / `EmptyState` / `ErrorState` (web `_components/states.tsx`; mobile `components/ui.tsx`): loading skeletons, empties written as **invitations** (title + what-to-do), and errors with a **retry** that never masquerade as "no data". Applied across every data screen (web home/schedule/members/attendance/templates; mobile schedule/class/check-in) — fixed two real bugs where a fetch error fell through to onboarding (web) / "no classes" (mobile). Soft-capacity red + ≤3-tap booking verified (already built in S5). Thin S7 **Push notifications** toggle on mobile profile (registers/unregisters this device's token — no server pref). NativeWind/Tailwind tokens already shared (ADR 11). Refs: tickets 09, 11.

### Phase 5 — Launch hardening

**Exit test:** v1 running in production, both apps published.

- **5.1 Reconciliation** — periodic recompute of `booking_count` from participations (safety net for the denormalized count). Refs: ticket 13.
- **5.2 Observability & abuse** — error tracking, structured logs, rate-limit the **public** drop-in endpoint (QR-in-gym is the main anti-spam; add a soft limit). Refs: ticket 25.
- **5.x Reminder scheduling — DONE for dues, off-host (ADR 75).** ADR 46 removed the two Vercel Cron jobs (proprietary + Hobby is non-commercial/1-per-day). v3.5 puts both routes on a **daily GitHub Actions** tick with the same `CRON_SECRET` bearer token, which locks us to no host. **Daily is a Neon limit, not a preference:** Neon Free sleeps after 5 min idle on ~100 compute-hours/month, so each ping buys ≥5 min of compute and a 15-min cadence would keep the DB awake until it hard-suspends. **Class** reminders stay off (ADR 54 schedules them on the device; the benefit is fewer no-shows, which v1 does not track). Anything sub-hourly needs a paid Neon plan first. Refs: ADR 75, 46, 34, ticket 17.
- **5.4 Backend restructure before the pilot — WAVE IN PROGRESS.** **Phase 0 done:** the test suite is a usable gate again (589 passing in 19s, from 27 failing in 5m49s), because thirteen procedures stopped writing identity tables from inside the tenant transaction and the mistake became a compile error (ADR [92](issues/92-identity-writes-leave-the-tenant-transaction.md)). **Phase 1 done:** the tenant transaction rolls back on a thrown `TRPCError` (ADR [13](issues/13-booking-write-atomicity.md) amended), a structural test refuses a tenant table without RLS, production stops sending raw Postgres text to clients, four unbounded reads got a ceiling, migration `0027` adds the four missing indexes, and the CORS wildcard is gone (ADR [93](issues/93-safety-pass-before-the-pilot.md), 604 tests passing). **Phase 2 done:** each repeated query has one copy again. The roster read, the payments reads, the class pre-read, the booking counter, the "notify the booked students" block and the repeated user-facing strings collapsed into flat functions in `packages/api/src`, and the extraction turned up a real defect: the owner's grace-period screen and the rule that enforces it carried two separate defaults (ADR [94](issues/94-one-copy-of-each-query.md), 617 tests passing). **Phase 3 done:** the rules left the routers. Ten moved into `packages/domain` with a test each, written before the caller switched, and the ADR writes down the line for what belongs there (ADR [95](issues/95-what-belongs-in-domain.md), 671 tests passing). Two real fixes fell out: both clients now ask the same `canBook` the server does, closing the deep-link gap where a class three weeks out showed a Book button that was then refused; and a template saved without edits stops writing to every future class. **Phase 4 done:** every rule has one definition, and the string boundary enforces itself (ADR [96](issues/96-one-definition-per-rule.md), 690 tests passing). It found the most so far: the QR check-in mutation was guarded by the 14-day attendance window rather than its own rule, so a student could mark themselves present at a class from last week; the query behind the scanner was bounded too tightly for a long class; `HttpUrlSchema` was the one field that skipped invisible-character stripping while being the one rendered as an `href`; and two tested reminder rules were never called at all. **Phase 5 done:** the notification path has a test (ADR [97](issues/97-the-notification-path-gets-a-test.md), 707 tests passing). It is the part of the backend that runs with nobody watching, and it had none. Eleven cases now cover the reminder SQL that actually runs, one parameter made 299 untestable lines testable, the claim-then-send gap is proved to cost the push and not the message, and both cron routes share one tested shared-secret guard. **Phase 6 done:** fewer round trips, and one rule for what a mutation dirties (ADR [98](issues/98-fewer-round-trips-and-one-invalidation-rule.md), 733 tests passing). Three of its five items were wrong or already done and were rejected with the evidence. The one that mattered was a cache bug: no booking and no attendance mark refreshed the gym's figures, so insights, the drifting list and a student's training stats sat stale after the thing that changed them. **Phase 7 done, and the wave with it** (ADR [99](issues/99-cover-the-procedures-a-pilot-gym-walks-first.md), **812 tests passing**, from 589 at the start of the wave). The onboarding funnel every pilot gym walks first had been untestable and now has 14 tests; the public drop-in, the destructive schedule writes and the attendance mutations are covered; `pnpm typecheck` now includes every `test/` directory; and a structural test requires each academy-scoped table to be erased or carry a written exemption. **The restructure is complete.** What remains before a pilot is operational, not code: `CRON_SECRET` is unset, dev and production share one database, and there is no backup story.
- **5.3 Release** — Vercel prod, Neon prod branch + migration run, EAS build + store submit, env promotion.

### v1.2 — Personal & Insight

**Exit test:** the student sees their own training (total/streak/next class); the owner sees gym activity + who's drifting; both read from attendance data already stored. Decision: ADR 39. **No migration, no cron.**

- **A.0 stats engine** — **DONE.** `packages/domain/src/stats.ts` (pure, 20 tests): `trainingStats`, `classifyDrift` (+ `DRIFT_THRESHOLDS`), `gymInsights`, `splitMyClasses`, `nextClass`. Sessions = `present` participations; per-academy; academy-zone Sunday-start weeks. Refs: ADR 39.
- **B.1 My Training stats** — **DONE.** `stats.me` on `enrolledProcedure` (present participations join `class` → `trainingStats`; academy zone resolved from templates, `academy-tz.ts`); mobile `MyTrainingCard` (total · month · streak · favorite · days since last). Refs: spec S7; ADR 39.
- **B.2 Training tab + next-class card** — **DONE.** `booking.mine` (caller's participations join `class`) split client-side by `splitMyClasses`/`nextClass` (`@matops/domain` added to expo); new `(tabs)/training.tsx` = next-class card + stats + Upcoming (cancel)/Past; tabs are now Schedule · Training · Check-in · Profile. Refs: spec S6.
- **B.3 Edit profile** — **DONE.** `UpdateProfileSchema` + `account.updateProfile` on `protectedProcedure` → `updateUserProfile`; email read-only; mobile profile Name/Phone editable, session refetched with `disableCookieCache` after save. Refs: spec S7.
- **C.1 Gym insights + drifting** — **DONE.** `stats.gym` (staff, 30-day window → `gymInsights` + new-members-this-month) + `stats.drifting` (owner, `max(startsAt)` per student → `classifyDrift`, ≥1-session members only, stalest first); dashboard Insights block + "who's drifting" widget linking to `/members?member=`. Refs: spec O1; ADR 39.
- **C.2 Tabbed member detail** — **DONE.** `membership.memberHistory` (owner; member's present participations + `trainingStats`/`classifyDrift`); member list row expands to Overview · Attendance tabs (paginated), deep-linkable from C.1. Fulfils spec O4 "attendance history". Refs: spec O4.

### v1.3 — Frictionless & Pay

**Exit test:** the common booking is one tap (home card); the owner clears a class's attendance in one tap; the owner sees who paid / who's overdue and confirms an "I paid" claim; dues reminders fire. Payments = **manual bank transfer only** (no processor). Decision: **ADR 40**. **Build order: F.3 → F.1/F.2 → P.1 → P.2 → P.3 → R.1 → R.2** (P.1 gates all payments; R.2 is a fast-follow, off the critical path). Only **P.1** has a migration (**0015**).

- **F.1 Today / next-class card** — **DONE.** A brand-tinted card at the top of the mobile schedule (S4) features the class the student would book next (soonest upcoming unbooked, else the soonest upcoming — derived from the `class.mine` data already fetched) with a single **Book** button + the existing soft-capacity confirm; shows a "You're booked" state when done, and nothing when there's no upcoming class. Reuse only — `booking.book` + the schedule read; no new backend. Mobile device check pending. Spec: S4 (amended).
- **F.2 Mark-all-present** — **DONE.** Domain-first: pure `bulkMarkTargets` in `attendance.ts` (booked+unmarked → present; leaves explicit absents + walk-ins) + 3 tests → `attendance.markAll` (staff, one bounded `UPDATE` in the RLS tx, respects the ≤14-day backfill via `canMarkAttendance`, returns the count) → web O5 **"Mark all present"** button (per-row Present toggle is the existing undo). Verified live on Neon (rolled-back tx). Mobile stays `—` (attendance is web/staff). Spec: O5 (amended).
- **F.3 Scannable venue QR — DOC RECONCILIATION (no code).** Already built — `apps/nextjs/src/app/_components/venue-checkin.tsx` renders a printable QR poster via `qrcode.react` (`QRCodeSVG`); the roadmap/CLAUDE.md just never flipped. Task: flip this note + the Phase-3.5 follow-up + the status banner to reflect it, remove the "needs a QR lib" line, one CHANGELOG line. **Do not rebuild.**
- **P.1 Dues + payment-claim schema & domain** — **DONE (foundation).** Migration `0015` adds four tenant-scoped tables (RLS `drop_in` pattern, **verified live on Neon** + a PGlite leak test): `membership_plan`, `member_dues` (a dedicated RLS dues row instead of a column on the RLS-less `member` table — ADR 40 implementation note), `payment_claim` (partial unique index = one open claim per member per `"YYYY-MM"` period), `payment_settings` (owner bank details). Pure `packages/domain/src/payments.ts` — `paymentStatus`/`rollNextDue` (UTC month math)/`paymentPeriod`/`claimDedupeKey`/`canClaim` + 13 tests. Validators added (`CreateMembershipPlanSchema`, `SetMemberDuesSchema`, `CreatePaymentClaimSchema`, `ClaimIdSchema`, …). Un-parked payments — ADR 40 written; spec §5/S9/O7 updated. Spec: O7, S9.
- **P.2 Owner: paid / overdue status** — **DONE.** `membership.members` (owner) now returns a per-member `dues` object — the RLS-scoped `member_dues`⋈`membership_plan` join + a last-confirmed-`payment_claim` aggregate, both on `ctx.db`, merged by `member.id`; status computed at read time via `paymentStatus` (never stored). Web O4: a payment-status **dot** (green/amber/red) per member, an **Overdue** filter chip, and plan / next-due / last-payment rows in the member-detail Overview. Verified live on Neon (rolled-back tx). Deps: P.1. Spec: O7.
- **P.3 Student pay: requisites + "I paid" + confirm** — **DONE.** New **`payments` router** (all RLS-scoped `ctx.db`): owner `plans`/`createPlan`/`deletePlan`, `setMemberDues` (upsert plan + next-due), `getRequisites`/`updateRequisites` (bank details), `claims`/`confirm`/`reject` (confirm rolls `next_due_at` one cycle in the one RLS tx); student `myDues` (dues + requisites + derived reference code + `canPay`) + `claim` (one open claim per period via `canClaim` + the DB partial unique index; optional `proofUrl`). Reference code = pure `paymentReference` (derived, not stored). Web: new owner **Payments** screen (O7 — claims to confirm · member dues · plans) + nav item + waiting-claims badge; **bank-details** field on Settings (O6). Mobile S9: **Membership dues** card on Profile (status + amount + next-due, requisites with **copy** buttons via `expo-clipboard`, **"I paid"**). `expo-clipboard` is loaded **lazily + guarded** so a dev client built before it was added degrades to selectable text instead of dropping the whole Profile tab; a dev-client rebuild enables one-tap copy. Verified live on Neon (rolled-back tx: claim under RLS, double-submit blocked, confirm rolls the due date); **mobile device check pending**. Deps: P.1, P.2. Spec: S9, O7.
- **R.1 Payment reminders** — **DONE.** Pure `buildDuesReminderMessage` (push + email, due-soon vs. overdue) + tests; `dues_reminder_period` column on `member_dues` (migration `0016`) = **one reminder per billing period** (auto-resets when a confirm rolls `next_due_at`); base-connection `claimDueDuesReminders` (atomic `UPDATE … RETURNING`, concurrency-safe) wired into `runReminderSweep`. Scheduled **daily** since v3.5 (ADR 75) from `.github/workflows/cron.yml`, not from the host, so dues reminders now fire on their own — the first message in the product that reaches a student with no person acting. Verified live on Neon (rolled-back tx: claims due-soon+overdue not paid, idempotent, re-eligible on a new period). Deps: P.1. Spec: O7; ADR 34/40.
- **R.2 Home-screen widget** — native widget (iOS WidgetKit / Android) mirroring the F.1 card; deep-link "Book" into the app; a read-only snapshot in a shared store (App Group / SharedPreferences) — no auth/API in the widget. **Fast-follow, last, off the critical path.** **Scaffolded, native build deferred:** the shared selection `nextBookableClass` is built + tested in `@matops/domain` (reused by F.1); ticket 27 promoted; full native handoff written. The remaining WidgetKit/AppWidget/App-Group work is device-only (no simulator/Xcode in env). Guide: [`docs/home-widget-implementation.md`](home-widget-implementation.md). Deps: F.1. Spec: S10.

### v1.4 — Rank & Notes

**Exit test:** a coach sets a member's belt (+ stripes) per discipline from the member list member detail, changing it records a promotion, and the student sees their rank + timeline read-only on Profile; a coach jots a staff-private note the student never sees. Rank is the coach's **judgment** — no automation, no progress prediction. Decision: **ADR 41**. Only **G.1** has a migration (**0017**). **Build order: G.1 → G.2 → G.3 → G.4.**

- **G.1 Rank + notes schema & domain** — **DONE (foundation).** Migration `0017` adds three tenant-scoped tables (RLS payments/`drop_in` pattern, PGlite leak test `rank-rls.test.ts`; **applied + verified live on Neon** — RLS + `*_isolation` policy + `matops_app` grant on all three): `member_rank` (one current rank per member+discipline, unique index = the upsert target), `rank_promotion` (append-only history), `member_note` (staff-private). Pure `packages/domain/src/rank.ts` — seeded `RANK_SYSTEMS` (BJJ belts + stripes, Judo belts), `isValidRank`/`formatRank`/`isRankChange`/`rankDisciplines`/`disciplineLabel` + 15 tests. Validators: `SetMemberRankSchema`, `ClearMemberRankSchema`, `AddMemberNoteSchema`, `NoteIdSchema`. Un-parked rank — ADR 41 written; spec O4/S7/§5 updated. Discipline stored as TEXT (validated in domain) so the model stays general. Spec: O4, S7.
- **G.2 Owner: set + promote rank per discipline** — **DONE.** New **`rank` router**: `forMember` (staff — current ranks + promotion history with promoter names), `set` (staff — validates via `isValidRank`, upserts `member_rank`, appends `rank_promotion` only when `isRankChange`, both in the one RLS tx), `clear` (staff). Web O4 member detail gains a **Rank** tab: current ranks per discipline, a discipline/belt/stripes picker → **Save rank**, and the promotion history. Discipline picker is populated from the seeded systems (no owner rank-system config in v1.4 — custom ladders parked; this folds the drafted "G.5"). Staff-tier so an instructor can set rank via API even though the web surface is owner-only O4. Spec: O4; ADR 41.
- **G.3 Student: view ranks + timeline** — **DONE.** `rank.mine` (enrolled, read-only) resolves the caller's `member.id` and returns their ranks + promotion timeline. Mobile S7 Profile gains a **My rank** card (per-discipline rank + a short promotions list); empty until a coach sets it. **Mobile device check pending.** Spec: S7; ADR 41.
- **G.4 Staff-private notes** — **DONE.** New **`note` router** (all staff-tier, never read by a student-facing route): `forMember` (notes + author name), `add`, `remove`. Web O4 member detail gains a **Notes** tab (textarea + Add, list with author/date + Delete). RLS scopes notes to the academy so all staff share them; the member never sees them. Spec: O4; ADR 41.

### v1.5 — Owner on the mat (installable PWA)

**Exit test:** the owner adds the web app to the phone home screen, it opens **standalone** (app icon, no browser chrome), and the four on-the-mat jobs — take attendance, cancel / edit a class, **share** the invite link + venue QR via the phone share sheet, approve a pending join — are thumb-reachable at phone size. Decision: **ADR [42](issues/42-owner-mobile-web-pwa.md)**. **No migration, no domain, no router change** — a client-shell + manifest concern; the tenant seam is untouched.

- **W.1 PWA manifest + install** — **DONE.** Next App-Router manifest route `apps/nextjs/src/app/manifest.ts` (`/manifest.webmanifest` — `standalone`, brand `theme_color #6a4dff`, `start_url "/"`, `192`/`512`/maskable-`512` PNG icons in `public/`, generated from the brand basketweave mark) + iOS home-screen metadata in `layout.tsx` (`appleWebApp` + a 180px `apple-touch-icon`; Safari ignores the manifest for add-to-home-screen) + `viewport-fit=cover`. **No service worker / offline** — modern Chromium install no longer needs one, and offline + native push are the deferred-native tail (ADR 42 cuts). Spec: O8.
- **W.2 On-the-mat interaction polish** — **DONE.** `env(safe-area-inset-*)` padding on the mobile shell (top-bar notch + bottom-tab home indicator; 0 on desktop, so desktop is untouched). O5 attendance **Present/Absent** become full-width ≥44px thumb targets on mobile (compact pair on desktop). Invite links + venue QR gain a **Share** button → the OS share sheet (`lib/share.ts` — `shareLink` + clipboard fallback; `useCanShare` reads `navigator` via `useSyncExternalStore` with a `false` server snapshot — no hydration hack, no effect). Spec: O8.

**Cut (ADR 42):** the O1 dashboard analytics reflow, editing payments / plans / settings on mobile, native push / offline, and any **unified / native owner app** (student stays native, owner stays web / PWA; a separate native owner app is revisited only on a native-only mat need _and_ the Apple-account / device-test blockers clearing). **Student web** stays out (Kano _Indifferent_). Verified: lint · typecheck · `next build` (the manifest route + all screens present). **Device install / visual check pending** (no simulator — the standing handoff pattern).

---

### v1.7 — Mobile dark-first design pass (Geist + shared language)

**Exit test:** the Expo student app opens **dark** (canonical pure black) with class times, capacity, prices and streaks set in **Geist Mono** (the "mat clock"), cards and callouts match the web (tight 3px radius, filled-vs-outline, dashed stripe), and Profile offers a **Light / Dark / System** toggle that persists. Decision: **ADR [44](issues/44-mobile-dark-first-design-system.md)**. **No domain / API / migration / router / token change** — presentation only, so the web can't regress.

- **U.1 Dark-first theme + Appearance toggle** — **DONE.** Mobile `ThemeProvider` (`components/theme.tsx`) defaults to dark, tri-state (Light / Dark / System), persisted in `expo-secure-store`, applied via RN `Appearance.setColorScheme` (NativeWind follows). New **Appearance** control on Profile (S7). Palette now derived from `@matops/ui/tokens` (hand-copied drift removed). Spec: S1–S9.
- **U.2 Geist typography + aligned kit** — **DONE.** `@expo-google-fonts/geist` + `-geist-mono` via `useFonts` (splash held); `Txt` / `Mono` / `Eyebrow` / `Stat` apply Geist + tabular mono to every data value. `components/ui.tsx` rebuilt to the web vocabulary — `Card` (filled/outline), dashed `Callout`, `StatusPill`, `CountBadge`, mono field labels, input focus ring, 3px radius — plus a `Blueprint` sign-in hero (the RN motif). Green: `pnpm -F @matops/expo typecheck · lint · format`; `expo export` bundles clean. **Dev-client rebuild + device check pending** (new font dep; no simulator — the standing handoff pattern).

**Cut:** none, full scope shipped. Follow-up note: NativeWind is later removed (ADR 36); the Expo kit stays as explicit RN styles in `apps/expo/src/components/ui.tsx`.

---

### v1.8 — Mobile ease-of-use (IA + core-flow friction)

**Exit test:** a student books any bookable class from the Schedule list in **one tap**; the two class tabs read as "all" (Schedule) vs "mine" (My classes) with a single next-class card; an **overdue** member sees a thin, self-clearing warning strip on the tab screens that taps through to dues; there is **no Check-in tab** — a walk-in scans the gym poster and the app books + marks them attended; **appearance / notifications / sign out** live on a Settings screen behind a Profile gear; booking shows a toast and the S5 action sits in the thumb zone. Decision: **ADR [45](issues/45-mobile-ease-of-use.md)**. **No domain / migration / back-end change** — reuses `booking` / `checkin` / `payments` / `academy` as-is.

- **M.1 Inline booking** — **DONE.** Shared `components/book-control.tsx` (`useBookClass` hook + `BookButton`) de-dupes the book rule (schedule + detail); each bookable Schedule row books in one tap (soft-cap confirm kept). Spec: S4/S5.
- **M.2 De-dupe class tabs** — **DONE.** Rename Training → **My classes** (display only; route file kept); remove Schedule's duplicate next-class card. Spec: S4/S6.
- **M.3 Overdue header (S11)** — **DONE.** `components/overdue-banner.tsx` — thin dashed error strip on Schedule / My classes / Profile when `payments.myDues.status === "overdue"`; taps to Profile dues; self-clears on confirm. Spec: new S11.
- **M.4 QR walk-in (S8 redefined)** — **DONE.** Removed the Check-in tab; new pushed `app/checkin/[academyId].tsx` (deep link `matops://checkin/<id>`) sets active academy → resolves the live class → book + attend. Web: the public `/checkin/<id>` page keeps the drop-in form + gains an "Open the app" deep link. No back-end change. Spec: S8.
- **M.5 Settings split (S12)** — **DONE.** `app/settings.tsx` (appearance + push toggle + sign out) behind a ⚙ gear in the Profile header; Profile now scrollable, identity + membership only. Spec: S7 + new S12.
- **M.6 Booking feedback** — **DONE.** Minimal `components/toast.tsx` provider (booking / cancel toast) + sticky bottom Book/Cancel bar on S5. Spec: S4/S5.
- **M.7 Dark-theme warmth** — **DONE (needs device).** Mobile-only override in `theme.tsx` warms the dark `card`/`popover` surfaces; shared web tokens untouched.

**Verify:** `pnpm -F @matops/expo typecheck · lint` green; repo-wide typecheck 17/17, lint 15/15, tests 50 pass. Real-device pass deferred (no simulator) — flagged in ADR 45.

---

### v1.9 — Internal Referrals (removed, ADR 142)

**Exit test:** staff attribute an eligible student once to any retained academy member and see confirmed current-month/lifetime payment performance by referrer; instructors cannot change an assignment, while owners can correct/clear it and inspect the complete audit. Decision: **ADR [52](issues/52-internal-referral-tracking.md)**. Migration `0018`; no student/mobile surface and no commission or payout behavior.

- **J.1 Referral domain + persistence** — **DONE.** Pure target/referrer/self/currency/month rules; `member_referral` current state + append-only `member_referral_audit`, both RLS-scoped with tenant indexes, unique student key, and self-referral checks. Focused domain and PGlite tests written (not executed in this agent session).
- **J.2 Staff API** — **DONE.** `referral.dashboard` aggregates contact-free membership/plan/dues data and confirmed claims by academy month/currency; `assign` is staff-tier and catches repeated/concurrent assignment as a precondition; `correct`/`history` are owner-tier. Corrections and audit writes share the tenant transaction.
- **J.3 O9 web ledger** — **DONE.** `/referrals` for owners/instructors with metrics, selectable referrer summaries, search and five filter dimensions, removed-history toggle, one-time assignment confirm, instructor lock, owner correction warning, and on-demand audit history. No O4/O7 owner controls leak into the screen.
- **J.5 Referrer-first rewrite** — **DONE.** J.3 shipped O9 as a student ledger: a referrer `<select>` and confirm button on every row, five filter dimensions above them. The screen now leads with the people who bring students in, ranked by how many, with their students as chips and the confirmed month/lifetime money they paid. Students nobody is credited for are a second section. **One dialog owns every write** — the header button, an uncredited student, or (owner only) a student chip on a card — and it says the permanence in words instead of nesting a `ConfirmDialog`. The picker only offers what the caller may do, so an instructor never reaches a locked state. Filters drop from six controls to search plus show-removed; plan and dues leave O9 for O4/O7; the metrics band becomes one sentence. No API, schema, or permission change: the client groups `referral.dashboard` students by referrer and reuses `groupMoneyByCurrency`, so the totals follow the rows on screen. Decision: **ADR [56](issues/56-referrer-first-referrals.md)**. Spec O9 updated.
- **J.4 Demo continuity** — **DONE.** Both seed modes include multiple referrers, unassigned students, a removed historical attribution, and confirmed payment history from before attribution; both teardown modes remove only their referral rows under the existing cleanup guarantees. Since ADR [65](issues/65-beta-demo-academy.md) the fake-academy mode builds **one** gym, "Alma beta", and the referral data also covers the `corrected` and `cleared` audit actions.

**Verify:** repo-wide typecheck (17/17), lint (15/15), and Drizzle migration check green. Focused tests are written but intentionally not run under the session rule. Manual desktop/PWA interaction pass remains.

---

### v2.0 — Mobile Wave A (kept promises + freshness)

**Exit test:** a student who books a class gets a notification two hours before it starts, and cancelling the booking silently drops it; pulling down on Schedule / My classes / Profile refreshes them; reopening the app after hours away shows current spots-left, not a stale count; the schedule row names the coach; opening a class shows who else is on it, names for an approved viewer and counts for a pending one. Decision: **ADR [54](issues/54-local-class-reminders.md)**. **No migration / domain / token change**; one additive read field.

- **N.1 Local class reminders** — **DONE (needs device).** `apps/expo/src/utils/reminders.ts` schedules an `expo-notifications` local notification 2h before a booked class, cancels it on cancel, and clears everything on sign-out or when the push toggle goes off. Payload matches the server push, so the existing tap router opens the class detail. Closes the gap ADR 46 left: the Settings copy promised reminders that nothing could send. Spec: S12 + §4.
- **N.2 Freshness** — **DONE (needs device).** `AppState` drives React Query's `focusManager` in `app/_layout.tsx`, `staleTime` is 30s, and a shared `components/refresh.tsx` `useRefreshControl` adds pull-to-refresh to the three tab screens (also reachable from the empty and error states, which now sit inside the scroll view). Spec: §4.
- **N.3 Rolling week window** — **DONE.** The Schedule query window was frozen in a `useMemo` with an empty dependency list; it is now computed per render, so midnight rollover is handled. Spec: S4.
- **N.5 Who's in the class** — **DONE.** The §4 schedule-privacy rule was locked in session 12 and never built. New pure `visibleAttendees` (`packages/domain/src/attendance.ts`, 6 tests): an approved viewer sees **all booked members** by name alphabetically, **pending ones included** (ADR [55](issues/55-attendee-names-include-pending.md) amends §4 — the original approved-only rule hid an ordinary member who trains on the same mat, and the count told the viewer nothing); drop-ins and anyone with no name on file stay a count; a pending viewer gets counts only plus `namesHidden` so the UI can say why; the viewer is never listed to themselves. New enrolled `class.attendees` read joins names inside the RLS transaction and counts drop-ins — no member-table lookup, since attendee approval no longer changes the answer. Mobile S5 gains a "Who's in" field; the detail screen finally scrolls, which its sticky-bar comment already claimed. Spec: S5 + §4.
- **N.4 Instructor on the row** — **DONE.** `class.mine` left-joins `user` for `instructorName` (the pattern `class.week` and `class.get` already use) and the Schedule row renders it, which is what S4 always said it did.

**Verify:** repo-wide typecheck 17/17, lint 15/15, prettier green. Domain tests for `visibleAttendees` written but not run (session rule). Device pass outstanding.

---

### v2.1 — Dashboard as a queue, not a report (O1)

**Exit test:** an owner opens the dashboard and, in five seconds, either sees a short list of things blocking them (each clickable, each able to reach zero) or one line saying the gym is clean. Nothing on the page is a number they cannot act on. **No migration; no new domain rule.**

- **D.1 The "needs you" queue** — **DONE.** The three triage cards (one of which, "Classes today", was not a task and duplicated the stat row beneath it) are replaced by a queue of blockers: payments to confirm, pending approvals, overdue members with the total owed, and drop-in leads from the last 7 days. Items render only above zero; an empty queue collapses to one line. Money reaches the dashboard for the first time — `payments.claims` is a new call, and the overdue count and amount come from the `dues` field `membership.members` already returned and the screen was discarding. Today's rows now name the coach and mark the caller's own classes **You** (`academy.current` gains `userId`). `/members?filter=overdue` turns the Overdue chip on, matching the existing `?member=` deep link. "On today" and the "Approve members" quick action are gone as duplicates. Spec: O1, O4.
- **D.2 Unmarked attendance** — **DONE.** Nothing told staff that a past class was never marked, so every downstream number (visits, attendance rate, drift bands) drifted wrong in silence. New pure `needsAttendance` + `UNMARKED_LOOKBACK_DAYS` (`packages/domain/src/attendance.ts`, 9 tests): a class is unmarked once it has ended, is live, somebody booked it, and nothing at all was marked. It deliberately skips a class **nobody booked** (an empty register cannot be marked, so the item could never clear) and a **partly marked** one (no-shows are normally left unmarked). `class.week` gains a `markedCount` subquery, the same shape `pendingCount` already had, so no second read is needed. The dashboard widens its window back over the look-back and computes `weekCount` from today forward. **This is the first queue item instructors get**, so the queue and its empty line are now staff-wide. Today's ended-but-unmarked classes also carry an **Unmarked** tag linking to O5. Spec: O1.
- **D.3 Day block upgrade** — **DONE.** Rows open the shared `ClassRoster` modal (already built for the O2 grid — no new component, the same optimistic marking), so attendance is taken from the dashboard instead of two screens away. Each row carries its state: **Now** while running, **Unmarked** once ended with no register, a quiet title once done. The block rolls to **Tomorrow** after today's last class ends, so an evening check is not a dead page. Two fixes fell out of it: `ClassRoster` now invalidates the `class` path as well as `attendance.list`, without which marking from a modal left the D.2 queue counting a class that had just been marked (this bit the O2 modal too — v2.4 V.3 later moved that invalidation from every mark to roster close); and `now` moved out of the window `useMemo`, which had frozen the clock at mount and would have called an ended class "now" on a long-open tab. Spec: O1, O2, O5.
- **D.4 Numbers with direction** — **DONE.** "84 visits this week" told the owner nothing without a baseline. `gymInsights` gains **`visitsLastWeek`**, counted in the same loop over the same 30-day window (no wider read: this week and last week both fit comfortably). New exported pure **`monthBucket`**, which also replaces the router's hand-rolled `sameMonth` string compare, lets `stats.gym` return **`newMembersLastMonth`** beside the existing this-month count. The `Stat` primitive gains an optional comparison line, painted **muted, never green or red** — a drop in visits is not an error, and hue-only direction fails both the callout vocabulary and colour blindness. The health row is three numbers now: visits this week vs last, new members this month vs last (owner), and the attendance rate. **`visitsLastMonth` was deliberately not built** — the previous calendar month does not fit inside the 30-day window, and widening the read would change what busiest / rate / by-weekday mean. Each stat states its own period instead of the section claiming one. Spec: O1.
- **D.5 Money this month** — **DONE.** New owner-only `stats.revenue`: confirmed payment claims for the academy calendar month against last, one figure per currency. It reuses the pure `groupMoneyByCurrency` the referral ledger already had, and the `monthBucket` D.4 added, so no new domain rule was needed. The SQL bound is a coarse 70 days (this month plus last is at most 62 on any calendar, plus room for the academy zone shifting a boundary) purely to stop the query growing forever; the exact month split happens in code. Currencies are never summed, and a currency billed in either month appears in both so a drop to zero shows. It sits at the head of the health row for owners and is absent for instructors, who never see money. `Stat` gains an optional `formatDelta` so the comparison line reads `↑ €120 vs last month` rather than a raw minor-unit count. Spec: O1.

**Series verify:** typecheck 17/17 · lint 15/15 · `next build` after every slice. Domain tests written across D.2 and D.4 (12 new) but not run under the session rule. **No browser pass** — the Chrome extension would not attach; the queue at 1 vs 5 cards, the day row at phone width, and the delta lines want an eyeball.

**Not in this series:** charts. `byWeekday` is sitting there and would look good as bars, but it answers no question an owner asks daily.

---

### v2.2 — Student onboarding funnel (ADR 57)

**Exit test:** a student standing in the gym scans a code, and a few minutes later has booked a class, without installing anything. **No migration; no new domain rule.**

- **E.1 Join QR** — **DONE.** The invite link is now also a QR code, on both the student and the instructor card. The gym's own moment of joining is face to face, and the lowest-friction hand-off between two people in one room is a camera scan, not a copy-paste into WhatsApp. The poster markup, the print CSS and the `qrcode.react` call moved out of `venue-checkin.tsx` into a shared `QrPoster`, so the two posters are one component. Printing is now scoped per card (`data-printing` on the card the button belongs to) because the settings page can hold two posters at once and the old `.qr-print` class would have printed both. Spec: O6.
- **E.2 One-step join** — **DONE.** The invite form asked for the magic-link email in the middle of the flow, so the student left for their mail app before committing anything, then came back to _more_ form. Name, phone and email are one step now; opening the emailed link completes the join by itself. The profile rides in the `callbackURL` rather than in `sessionStorage`, because the mail app often opens a different browser than the form was typed in. It is **base64url**, not query pairs: better-auth decodes the `callbackURL` a second time on verify, so a phone typed as `+380…` arrived as a space (checked against its `originCheck` regex, which the opaque form also satisfies). `sign-in.tsx` gained `SocialSignIn` / `OrDivider` exports so the join page reuses the Google button without a second email form under it, and the page reads the carried profile server-side, so no `useSearchParams` Suspense boundary is needed. Spec: S2.
- **E.3 Student web** — **DONE.** A student who joined on web landed on "You're almost in." forever, because every nav item is gated on `isStaff` / `isOwner`; the copy also lied to an **approved** student, who was never going to get staff tools. `dashboard-screen`'s non-staff branch now renders a **`StudentScreen`**: the rolling seven-day week grouped by day (Today first), time / title / discipline / coach / spots left, a **Booked** pill, and inline **Book** and **Cancel**. Over capacity it asks "book anyway?" through the existing `ConfirmDialog`, which is the soft-capacity rule the mobile `useBookClass` hook already applied. **No new procedure** — `class.mine` and `booking.book` / `cancel` are the calls the app makes, so the clients cannot drift. Two shell changes fell out of it: the nav renders only above one item (a one-tab bottom bar is not navigation), and **sign-out moved into the phone header**, which had never had one — a student on a phone, and an owner in the ADR 42 PWA, had no way to sign out. Suspended members get the §4 calm notice instead of a load error, with the query gated off. `now` is passed down from the screen rather than read per row, which `react-hooks/purity` rejects. Spec: S4.
- **E.4 Install card** — **DONE.** The PWA manifest has covered `/` since W.1 (`scope: "/"`), so the student week was already installable and nothing said so. A quiet card at the foot of the screen now offers **Install** where `beforeinstallprompt` fires, and the **Share → Add to Home Screen** wording on iOS, where no prompt exists. It hides itself once `display-mode: standalone` matches, so an installed student never sees it, and the suspended branch returns before it. It advertises **installing**, not a download, because no store listing exists — see ADR 57 §Consequences. The manifest description was owner-only wording ("Schedule, members, and attendance") and now names booking too, since students read it in the install prompt.

### v2.3 — Backend review fixes (ADR 60)

**Exit test:** the API has tests that drive the real routers, and every finding from the backend review is closed. **Two migrations (`0019` index, `0020` grants); no new domain rule.**

- **Q.1 API test seam.** **DONE.** `packages/api/test` is a third test home: `appRouter.createCaller` over the real middleware and the real SQL, against PGlite injected as `ctx.baseDb`. `createTRPCContext` went from three injected functions to one handle, and `withTenant` / `getMembership` / `getMemberById` / `getMemberIdForUser` / `listMembersOf` now take `exec` as a **required** parameter, because the `exec = db` defaults were what let a missed call site keep hitting the production pool with no compile error.
- **Q.2 Critical fixes.** **DONE.** The auth error hook logged the Better Auth context, which carries the **app secret** (rotate it on deploy). A template timing edit hard-DELETEd classes that `class_participation` and `drop_in` reference with `ON DELETE no action`, so one booking locked that template's time forever; it cancels and revives now. Class emails went out with every recipient in one `to:` field.
- **Q.3 Defect sweep.** **DONE.** `payments.myDues` (bank details) was readable by a **pending** member; `deletePushToken` had no owner check; `class.update` / `class.cancel` told students the wrong local hour; `template.update` reassigned the instructor to whoever edited; both reminder sweeps stamped "reminded" then sent serially; notifications ran inside the tenant transaction; the drop-in upsert erased a returning visitor's class and double-counted the visit. Migration `0019` indexes `member (organization_id, user_id)`; `0020` revokes matops_app's write access to the identity tables.
- **Q.4 Deletion + types.** **DONE.** `referral.dashboard` lost `metrics`, `referrerSummaries`, `plans`, `currentMonth`, `timeZone` and the per-student `plan` / `dues` (nothing read them since ADR 56), which also removed a join. Five copies of the academy-membership guard became one `requireMember`. `ParticipationRow` / `BulkMarkRow` use the existing domain unions; two `as unknown as` casts became `execute<T>()`. `Membership.role` / `.status` stay `string` on purpose: the columns are free text Better Auth also writes.

**Series verify:** typecheck 17/17 · lint 15/15 · `next build`. Router tests written (`template-edit.test.ts` added), **not run** under the session rule.

### v2.4 — Frontend review fixes (ADR 59)

**Exit test:** a crafted invite link changes nothing until the person presses Join, one rule has one home, and switching class in the attendance picker starts from a clean roster. **No migration; no new feature.**

- **V.1 Join link prefills.** **DONE.** `/join/[token]` auto-fired `membership.join` from the `?p=` blob on mount, and `joinPending` writes name and phone to the **global** `user` row. Both halves of that URL are public, so one link sent to a signed-in stranger renamed them everywhere and made them pending in the sender's academy, with no click. `?p=` is a prefill now; the signed-in branch renders the normal form filled in. ADR [59](issues/59-join-link-prefills-only.md). Spec: S2.
- **V.2 Dues match by id.** **DONE.** `membership.members` returned `planName` and no `planId`, so the O7 edit form matched the plan by name and fell back to `plans[0]`. An owner editing only the due date of a member on an archived plan, or on one of two plans with the same name, silently moved them to a different price. The read carries `planId`; an archived plan stays selectable for the member already on it, so a date-only edit does not force a plan change. Spec: O7.
- **V.3 Keyed roster + one class invalidation.** **DONE.** `<ClassRoster>` had no `key`, so React reused the instance across a class switch and "Mark N present" counted walk-ins ticked on the previous class. Keyed at all three mount sites. Marking a 30-person roster also fired 30 refetches of the 15-day `class.week` window (two correlated count subqueries per row); the `class` path is invalidated once, when the roster unmounts. Spec: O5.
- **V.4 One home per rule.** **DONE.** `capacityDisplay().isOver` had no caller outside its own test and was inlined at six sites; `attendanceCounts` and `bulkMarkTargets` were reimplemented in the roster; `DAY_LABELS` was copied; the mobile reminder lead was a second literal beside the server's `REMINDER_LEAD_MINUTES`; `spotsLeftLabel` / `clockParts` existed byte-for-byte in both clients. `packages/domain` gains `format.ts` and `grid.ts`, and the week grid and the printed poster now share one hour-slot rule so a gap on paper matches a gap on screen. The drift badge had already diverged (grey on O1, green on O4) and is one `DriftBadge`.
- **V.5 Mobile session hygiene.** **DONE.** `staleTime: 30_000` landed on a cache that neither sign-out nor magic-link verify ever cleared, and query keys carry no user id, so the next person to sign in on a shared phone could be served the previous one's academy and classes for half a minute. Both paths call `queryClient.clear()`. The Training tab's hand-rolled cancel (no `onError`, silent failure) uses `useCancelBooking`, and the local reminder store's read-modify-write is serialized.
- **V.6 Addressability + accessibility.** **DONE.** `/members` threw away its own query string on mount and two of its three tabs had no address; the tab is driven by `?tab=`. `Tabs` claimed `role="tablist"` with no `aria-controls`, panel ids, roving `tabIndex` or arrow keys — all four uses are plain view switches, so it is a labelled button group. The `Stat` delta read as a bare number (an `aria-label` on a generic `<span>`), the referrals dialog suppressed its own description, and the attendance class picker had no accessible name. The week grid's now-line no longer lands on the wrong row for an evening-only gym.

**Series verify:** typecheck 17/17 · lint 15/15 · `next build`. Domain tests added (`grid.test.ts`, `format.test.ts`, `booking.test.ts`), **not run** under the session rule. The mobile fixes (V.5) want a device pass.

### v2.5 — Coach workload & coverage (ADR 62)

**Exit test:** the owner sets a coach on a template, records a cover night on last Tuesday's class without any student getting a push, and reads each coach's classes led, time on the mat, and how much of it got marked. An instructor sees their own card and nobody else's. **No migration; no scheduler.**

- **K.0 `coach.ts` engine.** **DONE.** Pure, tested: `coachWorkload` / `coachWorkloadFor` / `coachBreakdown` / `coachWindowRange` / `COACH_WINDOWS` / `canReassignCoach` / `formatMatTime`. Led = not cancelled, not deleted, already ended; marked = at least one attendance mark; a visit is a `present` participation, so drop-ins never count and O10 always agrees with O5. **Averages divide by marked classes**, never by all led classes. `localDate` was private to `stats.ts` and moved to a shared `local-date.ts` rather than being copied. Refs: ADR 62, [39](issues/39-attendance-derived-stats.md).
- **K.1 Coach picker.** **DONE.** `class.instructor_id` has been `NOT NULL` since Phase 2, but both create paths defaulted to the acting user, no client sent the field, and the web never called `class.update` — the column held whoever typed the template in. A picker on the O3 template form and the O2 one-off form, fed by a new staff-tier `membership.instructors` (the owner-only `membership.staff` carries emails and returns `member.id`, where this needs `user.id`). `requireInstructor` guards all four write paths; the column has no FK and no RLS of its own, so nothing else stopped an arbitrary user id being written there. A departed coach stays selectable so opening an edit form never silently reassigns. Spec: O3, O10.
- **K.2 Cover night.** **DONE.** `class.setInstructor` behind a narrow `SetClassInstructorSchema`, so recording a cover cannot overwrite the title, capacity or time from a stale form. Permission is the pure `canReassignCoach`: any staff on a class that has not started, owner only once it has. `classChange` takes **`now`** (required, so the compiler forced the one existing call site to decide) and returns `historyOnly`, so correcting a finished class notifies nobody. The notify block moved out of `class.update` into a shared `notifyBookedOfChange`. The control lives on `ClassRoster`, which serves both the O5 screen and the O2 detail modal. Spec: O5, O10, §4.
- **K.3 Coach reads.** **DONE.** `stats.coaches` (owner, whole roster, name-ordered, departed coaches last and flagged) and `stats.coach` (staff; own card unless you are an owner). Two bounded reads on the RLS-scoped `ctx.db` covered by `cl_by_academy_start` / `cp_by_academy_class`, then the pure engine — read-time, no cache, the ADR 39 call. The window is a three-value enum, not a free range. New `packages/api/test/coach-stats.test.ts` (8 cases over real routers and real SQL on PGlite) covers attribution, cancelled-versus-led, cross-academy isolation and all three permission rules. Spec: O10.
- **K.4 O10 screen.** **DONE.** `/coaches`, staff nav item. Window switcher, one card per coach: classes led, time on the mat, students, average headcount, attendance marked, cancellations. Expanding loads which classes, by weekday, by week, and the classes-led list. **Name-ordered, never sorted by headcount** — that measures the timeslot, not the coach. When some classes are unmarked the card says so in a sentence, so a missing register is not read as a weak coach. Spec: O10.
- **K.5 O1 unmarked nudge.** **DROPPED — already built.** `needsAttendance` (`packages/domain/src/attendance.ts`) has driven the dashboard "Classes to mark" queue since v1.2, and its rule is better than the one drafted here: it skips classes nobody booked (an item that can never be cleared teaches an owner the queue lies) and partly-marked ones, and its window is shorter than the 14-day backfill so every item it reports is still markable. The duplicate `unmarkedClasses` written in K.0 was deleted rather than shipped. Refs: ADR 62 Consequences.

**Series verify:** typecheck 17/17 · lint 15/15 · **410 tests green** across five suites (domain 245, db 82, api 62, validators 18, notifications 3). Running them surfaced a pre-existing seam defect that had the api suite failing in 366s; it is fixed in the code, not the tests, under ADR [66](issues/66-identity-reads-run-on-the-tenant-transaction.md). `next build` **not run** (no `AUTH_SECRET` in this environment) and the screen has not been rendered in a browser.

### v2.6 — Settings splits by job (ADR 63)

**Exit test:** an owner adds a coach, invites a student, prints the check-in poster and edits the bank details without opening Settings once. **No API, permission, schema or migration change.**

- **L.1 Each control moves to the screen that uses it.** **DONE.** `Staff` (list + instructor invite link) renders at the bottom of `/coaches`, below the workload cards and behind an `isOwner` gate — instructors reach that screen for their own card, while `membership.staff` and both role mutations are owner-tier. The pending-coach queue stays on top: someone is waiting in it. The student `Invites` card sits above the `/members` tabs; `VenueCheckin` moved inside the **Drop-in leads** tab, since that poster is the only thing that creates a lead; `PaymentRequisites` became a fourth **Bank details** tab on `/payments`. Settings keeps the academy name and code. Spec: O4, O6, O7, O10.

**Series verify:** `pnpm -F @matops/nextjs typecheck` · `lint` green. `next build` **not run** (no `AUTH_SECRET` here); the moved screens have not been rendered in a browser.

### v2.7 — The instructor link grants the instructor role (ADR 64)

**Exit test:** an owner sends the instructor link to someone already waiting as a student, and approves them as a coach from the Coaches queue. A member who joined by academy code is switched to instructor from their member detail. **No migration.**

- **M.1 Newest link wins, while pending.** **DONE.** The idempotent branch of `createPendingMembership` returned early and kept the stale `invitedRole`, so an invited coach was approved as a student. A **pending** row now takes the role of the link just opened; an **active** row is still left alone. `membership.join` already returned `{ status, alreadyMember }` and the join screen now reads it, so an already-active member is told to contact the gym instead of being promised an approval that is not coming. Spec: S1-S3, §4.
- **M.2 Two queues, two decisions.** **DONE.** One pure rule, `isPendingCoach` (pending **and** `invitedRole === "instructor"`), splits the list in the three places it appears: the Members requests tab is the student queue, pending coaches wait at the top of Coaches (owner-only), and the O1 dashboard carries "Pending approvals" and "Coach requests" as separate items pointing at the two screens. Approving a coach grants schedule and attendance tools, which is a staffing call, not a student one. Spec: O1, O4, O10.
- **T.1 The person, not the gym.** **DONE.** `/profile` reuses `account.updateProfile` unchanged — the same three fields, the same `UpdateProfileSchema`, the same read-only email the mobile S7 screen has always had. The route's `page.tsx` is a server component that reads the session and passes name / email / phone down, so there is no second session fetch and the web auth client still needs no `inferAdditionalFields`; a save calls `router.refresh()` so the sidebar name changes with the screen. Appearance and sign out sit here too and stay in the sidebar as well, because both are used from every screen. Spec: O11, S7.
- **T.2 Reached from the footer, not the nav.** **DONE.** The sidebar footer block (avatar, name, role) becomes the link, and the mobile top bar gains the same avatar — the phone tab bar already carries seven items for an owner. A route with no nav item, the O5 Attendance pattern. `listMembershipsForUser` selects Better Auth's own `member.created_at` and `academy.current` returns it as `joinedAt`, the one fact the "member since" line needed; no write, no migration. Not role-gated: a student on the web (ADR 57) has the same footer. Spec: O11, O6.

- **M.3 Instructors join through an invite.** **DONE.** The instructor link creates a pending coach request. Owner approval grants the instructor role. Approved roles are read-only, and direct student promotion is unavailable. Spec: O6.

**Series verify:** typecheck 17/17 · lint 15/15. `next build` **not run** (no `AUTH_SECRET` here). Domain tests cover `isPendingCoach`; the never-ownerless guard over the wider role set is covered by the existing `membership.test.ts` cases.

### v3.0 — In-app QR scan (ADR 70)

**Exit test:** a member standing at the gym door opens the app, taps **Scan**, points the phone at the poster, and is booked + marked present. No browser, no deep link. **No migration, no router change.**

- **X.1 The Scan tab.** **DONE.** A fourth tab whose only job is check-in: Schedule · My classes · **Scan** · Profile. This reverses ADR 45's three-tab rule, because the old member path cost four taps and a browser round trip through a custom-scheme hand-off that a browser is free to ignore (the same hand-off that already fails for Google sign-in). A tab, not a header button, because check-in is a moment with its own intent. Spec: S8.
- **X.2 The phone's own scanner, not ours.** **DONE.** `CameraView.launchScanner()` from **`expo-camera`** presents the OS sheet (`DataScannerViewController` on iOS 16+, the Google code scanner on Android), so there is no camera preview, overlay, or torch of ours to own untested. `CameraView.isModernBarcodeScannerAvailable` covers the phones that cannot present one (iOS 15, Android without Play Services): they are told to use their camera app on the poster, which is the old flow. Camera permission is asked on the first tap, and a permanent refusal shows a link to system settings. Spec: S8.
- **X.3 One pure parser, nothing else new.** **DONE.** `parseCheckInLink` (domain, tested) pulls the academy id out of the scanned string and returns `null` for anything else, including the gym's own `/join/<token>` invite poster. A regex rather than `new URL()`, because Hermes does not parse custom schemes. The poster, the URL it encodes, the public drop-in page, its "Open the app" deep link, `checkin.today` / `checkin.checkIn`, and the `checkin/[academyId]` screen are all untouched. Spec: S8, §4.

**Series verify:** `@matops/expo` typecheck + lint green; repo typecheck 17/17 · lint 15/15. **Not verifiable here:** `expo-camera` is a native module and a camera never works in the iOS Simulator, so the scan itself needs a real phone. Queued in `docs/mobile-device-test.md`.

### v3.1 — A pinned map link for the academy (ADR 71)

**Exit test:** an owner pastes their Google Maps pin into Settings, checks it with the live preview, and a member tapping the address on Profile lands on that exact pin. **Migration `0022`.**

- **W.1 One nullable column, one pure rule.** **DONE.** `0022` adds `organization.map_url`. `academyMapUrl(address, mapUrl)` in `@matops/domain` returns the pinned link when there is one and falls back to the Google search URL built from the address, so every surface reads one rule. Spec: O6, S7.
- **W.2 The value is an href, so the host list is closed.** **DONE.** `MapUrlSchema` narrows `HttpUrlSchema` to a fixed list of map hosts (`maps.google.com`, `maps.app.goo.gl`, `maps.apple.com`, `openstreetmap.org`, `osm.org`, `waze.com`, and `google.com` only under `/maps`). The host comes from `new URL()`, not a regex: a browser reads a backslash in the authority as a path separator, so a regex host group can be pointed at the wrong host. Spec: O6, §4.
- **W.3 Both clients open the pin.** **DONE.** The web Settings card gains the input plus a live **Check the pin ↗** preview built from the same helper; the mobile Profile opens the pinned link directly and falls back to `maps://` / `geo:` so the tap reaches the phone's own map app. Spec: O6, S7.

**Series verify:** typecheck 17/17 · lint 15/15. `next build` not run for this wave. Migration `0022` applied to Neon (checked 2026-08-22).

### v3.2 — The student web reaches parity (ADR 73)

**Exit test:** a student signed in on the web has the app's four jobs minus Scan — books from the week, opens a class and sees who's on it, reads their own training on My classes, pays their dues and taps "I paid", and reads their rank on Profile — all inside the same shell an owner uses. **No migration, no new procedure, no new domain rule.**

- **Y.1 The shell carries a student.** **DONE.** Both nav blocks were wrapped in `items.length > 1` and a student qualified for exactly one item, so the sidebar and the bottom tab bar were built and switched off. Four student items (Schedule `/` · My classes `/training` · Dues `/payments` · Profile `/profile`) turn them on with no new chrome. The pending banner, the avatar link, the theme toggle and sign out already rendered for a student and did not change. The switcher also moves from `academy.listMine` to `academy.memberships`: `isWebLensMembership` filters to owner / instructor, so a student in two gyms saw no switcher at all, while the ADR 49 post-login gate offered them both. Owner and instructor nav is unchanged. Spec: S4, S11.
- **Y.2 My classes on the web.** **DONE.** New `/training`: the next-class card, the My Training stats card, Upcoming with Cancel, and a read-only Past list. Reads `booking.mine` + `stats.me` and divides them with the same pure `splitMyClasses` / `nextClass` / `lastClassLabel` the Expo tab calls, so the two clients cannot drift. Past is uncapped, and a class the gym cancelled carries no Cancel button, matching S4 and the app. Suspended members get the §4 calm notice and the query is not sent. Spec: S6.
- **Y.3 Class detail on the web.** **DONE.** New `/class/[id]`, the first dynamic route under `(app)/`, reached from any schedule or My-classes row. `class.get` + `class.attendees`, the same `capacityDisplay` label, the same soft-capacity "book anyway?" confirm, a class that already started says so rather than showing nothing, and the ADR 55 who's-in rule unchanged (names for an approved viewer, counts plus a reason for a pending one). Open to every role, since the procedures are `enrolledProcedure`. Spec: S5.
- **Y.4 Dues on the web.** **DONE.** `/payments` branches on role instead of gaining a second route: an owner gets O7, everyone else gets their own dues (amount, status, plan, next due, bank details and reference with the existing `CopyButton`, and **I paid** behind a confirm). This also closes a live defect: a student who typed `/payments` used to get a screen of failed owner queries. `payments.myDues` is a `memberProcedure`, so a **pending** member has the tab hidden and the page explains rather than erroring. Spec: S9, O7.
- **Y.5 Rank, address and the overdue strip.** **DONE.** `/profile` gains **My rank** (`rank.mine`, `formatRank` + `disciplineLabel`, plus the last five promotions) and the academy's address with an **Open in maps** link built by the same `academyMapUrl` the owner previews in Settings (ADR 71). The **S11 overdue strip** lands in the shell under the pending banner, so it follows a student across every screen; it is gated on `isActiveMember`, because `payments.myDues` is a `memberProcedure` and refuses a suspended member; it self-clears on the next refetch after the owner confirms a payment, and it matters more here than on the phone because the web has no push and no local reminders (ADR 46, ADR 54). Spec: S7, S11.

**Series verify:** typecheck 17/17 · lint 15/15 · `next build` green, the first since v2.4, with `/training` and `/class/[id]` in the route table. Tests **not run** under the session rule; the one rule that moved into `packages/domain` (`lastClassLabel`, previously copied in both clients) carries a case in `stats.test.ts`. The screens have not been walked through in a browser here — that is the `pilot-plan.md` dry run.

### v3.3 — Web shell seams (ADR 74)

**Exit test:** a screen under `AppShell` reads the academy without a loading branch, book and cancel invalidate the same thing wherever they are called, a role that cannot open a page is told so instead of shown failed queries, and the day bucketing and the dues words exist once for both clients. **Refactor only: no migration, no procedure, no screen redesigned.**

- **Q.1 The academy is context.** **DONE.** `AppShell` resolves `academy.current` and already refuses to render a child until it is a real membership, but thirteen screens asked again and re-wrote the loading / failed / none triple around a value that could not be null. `_components/academy.tsx` provides it once; `useAcademy()` returns a non-null membership and throws if called outside the shell. Spec: unchanged.
- **Q.2 Book and cancel are one hook.** **DONE.** Three screens had copied the mutation pair and two invalidated different query paths, so a booking made on one could leave the other stale. `_components/use-booking.ts` owns the pair, the invalidation set (`class` + `booking`) and `busyFor(classId)`, mirroring the Expo `book-control.tsx`. Spec: S4, S5, S6.
- **Q.3 One access table.** **DONE.** `_components/routes.ts` lists the owner-only (`/members`, `/referrals`, `/settings`) and staff-only (`/schedule`, `/coaches`, `/attendance`) paths. The sidebar asks it what to show and the shell asks it whether to render at all, so an instructor who types `/members` gets `NoAccessState` rather than a screen of refused queries. The tRPC tier is still the guard. Spec: §3 role split.
- **Q.4 One place for dates.** **DONE.** 24 `Intl.DateTimeFormat` instances across 14 screens became 12 named exports in `~/lib/format.ts` (the poster keeps its own, pinned to `en-GB`), which re-exports the shared `@matops/domain` rules, the arrangement `apps/expo/src/utils/format.ts` has had since v1.8. Spec: unchanged.
- **Q.5 Three rules move down.** **DONE.** `dayKey` and `groupByDay` (the same local-day bucketing loop in the staff schedule, the student schedule and the Expo schedule) and `PAYMENT_STATUS_LABEL` (the dues words, spelled out separately in each client) now live in `@matops/domain`, with tests for the first two. Spec: S4, S9.

**Series verify:** typecheck 17/17 · lint 15/15 · `next build` green · `pnpm test` **456 green** (domain 275 · db 82 · api 72 · validators 24 · notifications 3), including the six new `dayKey` / `groupByDay` cases in `packages/domain/test/format.test.ts`.

### v6.7 — The policy comes to the form, and the mat has a warning on it (ADR 121)

**Exit test:** a visitor fills in the wall-poster form, picks a class, then taps **What the gym stores about you**. The policy opens over the page. They close it and every field is exactly as they left it. They tap **Read the training risk notice**, read that grappling is full contact and that Alma beta accepts no liability except for negligence, close it, tick both boxes and check in. Leaving the risk box unticked shows a message on it instead of a dead button. **No migration.**

- **B.3 A policy opens where the person already is.** **DONE.** Both documents are dialogs, never a navigation. The form stays mounted, so nothing is remembered or restored because nothing is unmounted. `policy-text.tsx` holds the prose with no page chrome, so `/privacy` and the dialog render the same component and cannot disagree. A required second tick covers the training risk, naming the academy rather than matops, and saying plainly that it is not the waiver. Spec: **§4, O6.**

**Settled, not left open:** the risk tick is **enforced in the browser and stored nowhere** — no column, no field on `PublicBookingSchema`, no migration. The gym already relies on the **waiver signed at the desk**, and a tick on a stranger's phone would be a weaker copy of a document that exists on paper, so storing it would only invite someone to treat it as the stronger one. **Still open:** a gym cannot set its own wording.

### v6.6 — A form never goes dead (ADR 120)

**Exit test:** on the wall-poster form a visitor types letters into the phone box and nothing lands there, because the field only takes what a number can be spelled with. They leave the email as `ewe` and press **Check in**. The button presses. The email field turns red and reads "Enter an email address, like you@example.com", and it takes focus. They fix it, the message goes as they type, and the next press books them. The same holds on `/book/<code>`. **No migration.**

- **B.2 A submit button is disabled only while its request is in flight.** **DONE.** Never for validation. The old form died silently: `toE164` hands back an empty string for a value it cannot read, `canSubmit` gated on that, and because submit never fired the browser's own check on the invalid email never ran either. The field now drops characters a number cannot contain as they are typed, which is the root fix and covers all six forms that share it; each form parses the exact payload it is about to send with the schema the procedure will use, so client and server cannot disagree; and the message lands on the field through the existing `FieldError` with `aria-invalid`, focus to the first bad control and a clear on edit. A refused drop-in refetches the class list, because a closed class left on screen is the same dead end with a message on it. Spec: **§4, O6.**

**Left open on purpose:** `class-roster.tsx` ("Add visitor") and `profile-screen.tsx` (Save) still disable on validation and still carry the phone trap. Neither faces a stranger with nobody to ask, so they are their own slice.

### v6.3 — The visitor picks the class (ADR 117)

**Exit test:** a gi class and a no-gi class run at the same time. A visitor scans the poster on the wall, and the form asks which one they are here for. They pick no-gi, leave four fields and a consent tick, and the coach sees them on the **no-gi register**, not on neither. Later that afternoon someone else scans the same poster with no class running: the form offers this evening's classes instead, they pick the 19:00, and the owner sees a lead with a **booking** on it that they can mark present or absent when the person turns up. A third visitor picks **"I'm just visiting"** and is still captured as a lead, with no class. **No migration.**

- **B.0 The rule is two lists, because they mean two things.** **DONE.** `visitorClassChoices` splits the academy's classes into the check-in set (picking one writes an **attendance**, the person is in the room) and what is coming up (picking one writes a **booking**). A class starting within the hour is in the check-in window already, so it is dropped from the second list by id: the same class offered twice, once to attend and once to book, is a choice nobody can answer. Capped at six, because a stranger on a phone has to read them.
- **B.1 The form asks, and the server does not believe it.** **DONE.** `dropIn.academyInfo` returns the classes to offer, `dropIn.submit` takes the pick, and the submit re-resolves both lists at write time and refuses an id not on them: a class that ended while the form sat open, one the owner cancelled, and another gym's class are all the same refusal. `classId` rides an unauthenticated write, so it is a hint and never a fact. One class on is pre-selected, so the common case is still one tap. The write reuses `createDropIn` and `bookVisitor`, so the dedupe by phone, the one row per lead per class and the lead pipeline are untouched. Spec: **§4, O4, O5.**

**Left open on purpose:** staff still cannot book a lead onto a future class. The leads screen shows a `nextBookingAt` it has no action to create, and the desk's "Add visitor" box is capped at the markable window, so a lead who phones the gym is still not covered. That is its own slice.

### v6.2 — The public booking API and the drop-in lead path (ADR 115) (public booking removed, ADR 142; the lead path stays)

**Exit test:** an owner ticks "Share this class publicly" on the Tuesday template and switches Public booking on in Settings. They text `/book/990001` to someone who asked about training. That person picks Tuesday, leaves four fields and a consent tick, and appears in Drop-in leads as a new lead from the shared link with a booking on Tuesday. Nobody can see how full the class is. The visitor turns up, the coach marks them present on the register, and the owner's dashboard shows one under **Trained, not joined**. The owner opens the lead's ⋯ menu, copies the join link, sends it, and taps **Mark invited** (the lead reads Invited; copying alone changes nothing). The person joins with the same phone written differently, and the lead flips to Joined with the member linked. The same visitor comes back on Thursday and **Tuesday's register still shows them**. **Migrations `0037`-`0040`.**

- **A.0 The register bug came first.** **DONE.** `drop_in` was one row per phone with a single `class_id`, and both the staff roster and the student attendee count read that pointer, so a second visit silently rewrote the first class's register. This was live before any API existed, reachable today from "Add visitor". `drop_in_visit` is one row per lead per class with the booking and attendance axes `class_participation` already uses; `drop_in.class_id` and the hand-maintained `visit_count` are gone, because a count of `present` rows cannot drift from the rows. A booked visitor can be marked **absent** for the first time. Spec: **O5, O4.**
- **A.1 A stage is the handled flag the queue never had.** **DONE.** `new` / `contacted` / `invited` / `joined` / `ghosted`, stored, beside an activity line that is always derived. Keeping them apart is the point: someone who trained twice and was never followed up is stage `new` with activity "trained 2 times", which a single status field would hide. `linkLeadOnJoin` matches a self-join on the **last nine digits** of the phone, so conversion needs no per-lead token and works however they joined. The dashboard gains **Trained, not joined** and drops the 7-day window the spec used to apologise for. Spec: **O1, O4.**
- **A.2 Publication is a copied flag.** **DONE.** `public_bookable` on the template, copied onto the class at materialization, off by default. Copied and not joined, because a one-off class has no template and an owner can unshare one date without touching the recurring template. This is also how kids classes stay off the internet. Spec: **O3.**
- **A.3 One switch, one publishable key, one optional allowlist.** **DONE.** Columns on `organization`, next to `public_code`, so key resolution is the base-connection read `findAcademyByCode` already was and there is no new table or policy. Switching off closes the surface and keeps the key. Spec: **O6.**
- **A.4 The deny list is enforced by the query.** **DONE.** The read helpers select five columns and `publicClassView` returns those plus `bookable`, so no response body can carry capacity, a count, a coach or a template id. An unshared class answers `404`, never `403`, so the API cannot confirm a private class exists. Spec: **O6.**
- **A.5 A booking makes a lead, never an account.** **DONE.** Idempotent by (lead, class), so a double tap on a bad connection is harmless. Booking closes 60 minutes out, which stops a stranger booking a class already on the mat. Cancelling keeps the lead. **The limits ride the existing in-process brake**, which ADR [116](issues/116-rate-limiting-and-the-cost-ceiling.md) settled in the same window: `take()` owns the product rule ("3 bookings per phone per day") and a WAF rule at the edge owns the bill, so there is no durable counter. Spec: **O6.**
- **A.6 The shared page is a consumer of the API.** **DONE.** `/book/<code>` uses the academy's own key, so any gap in the contract shows up in our page before a customer's site hits it. Spec: **O6.**
- **A.7 One page an integrator can build from.** **DONE.** Four calls, the error table, the limits, and the two lines the calling page must show: the consent line with the privacy link, and the waiver signed at the desk.

**Series verify:** typecheck 17/17 · lint clean on every package touched. New tests written: `packages/domain/test/leads.test.ts` and `public-api.test.ts` (the phone matcher, both queues, the funnel, the window caps, the cut-off, the projection's field list, CORS); `packages/db/test/dropin.test.ts` rewritten against the real helpers and covering the Monday-then-Wednesday register case plus a `drop_in_visit` RLS leak test; `packages/api/test/public-booking-api.test.ts` (the key, the deny list, 404-not-403, the cut-off, idempotency, a full class, cross-academy refusal, the limits and `Retry-After`) and `leads.test.ts` (the stages, the phone match at self-join, and a structural test that fails if a fourth file in `packages/api/src` reads the visits table). **The vitest suites were not run**, per the session rule: run `pnpm test`. Migrations `0037`-`0040` were replayed on a throwaway PGlite (which caught a real bug: drizzle renders a column unqualified inside a raw `sql` template, so the three leads-list correlated subqueries were ambiguous and now spell out their table aliases), then **applied to Neon** 2026-08-30 and verified live: **applied to Neon** 2026-08-30 and verified live: the backfill made one visit row for each of the two class-linked leads (`none` / `present`, `attended_at` set from `last_visit_at`) and no visit is orphaned; `drop_in.class_id` and `visit_count` are gone; `drop_in_visit` has RLS on with `drop_in_visit_isolation`, all four `matops_app` grants and its four indexes; the five existing leads all read `stage = new`, `source = wall_qr`; `public_bookable` is on `class` and `class_template`, default false, and none of the 677 classes is shared; the one academy has public booking off with no key; and under `SET LOCAL ROLE matops_app` the academy reads its own two visits and five leads, a foreign id reads zero of each, a cross-academy INSERT is refused by the policy, and an unset `app.academy_id` reads zero. **Nothing was looked at in a browser.**

### v6.1 — A note on one run of a block (ADR 113) (removed, ADR 142)

**Exit test:** an owner writes "comp team joins from week 2" on the September run of Closed guard. February's run of the same block is untouched, and so are the block's own notes in the library. A coach opens a class that week and reads it under the theme, labelled This run. A student sees neither. The stretch ends, and the note can still be edited. **Migration `0036`, one nullable column, one new procedure.**

- **L.7 The gap was a missing object, not a missing field.** **DONE.** ADR 105 §D.2 made a placement a reference so renaming a block renames it everywhere, and that left nothing that could be said about one run of it. Editing the block's notes to describe September rewrites February and every past placement. The curriculum plan asked to watch what goes into block notes before structuring them; what was wanted was a second smaller field about the weeks, not more structure in that one. Spec: **O13.**
- **L.8 One nullable column, on the row that already means "this run".** **DONE.** Since ADR 112 a placement row is one theme on one stretch, exactly what the note is about, so `curriculum_block.notes` needs no join, no table, no policy and no grants.
- **L.9 Two fields, two names.** **DONE.** The failure mode here is two boxes called Notes and nobody knowing which to use, and that is a naming problem. Block notes say what the block covers and change every run on purpose; **This run** says what these weeks are doing about it and changes nothing else. On the plan the run note sits under the block's with a brand rule down its left edge; on the class it gets the words, because a coach reads it there with no timeline around it.
- **L.10 Writable after the stretch has ended, on purpose.** **DONE.** ADR 109 froze settled because dates decide which classes fall inside a block. A note decides nothing, so `setRunNote` carries no editable guard and is the only write a settled stretch takes besides renaming its block. That makes it the cheapest form of **C.2's taught line** and the first raw material **C.6** can read, without blocking C.2, which is per class and still the better answer.
- **L.11 Staff only, and Undo carries it.** **DONE.** `forClass` returns `run` under the same gate as `notes`, so a student never sees it whatever the ADR 110 switch says. `place` takes an optional note so Undo on a removed stretch restores what was written on it, rather than putting the block back empty.

**Series verify:** typecheck 17/17 · lint clean on every package touched · `next build` green · four router cases added over PGlite (a note stays on its own placement and leaves the block and the other run alone; a settled stretch takes a note and clears it while still refusing `unplace`; staff read the note on a class and a student never does; a student and another gym are both refused the write), plus every `forClass` assertion extended with `run`. **The vitest suites were not run**, per the session rule: run `pnpm test`. Migration `0036` is a plain nullable `ADD COLUMN`, **applied to Neon** 2026-08-30 — 37 rows, every existing placement null, and the tenant seam re-checked under `SET LOCAL ROLE matops_app`. **Nothing was looked at in a browser.**

### v6.0 — Several blocks on one stretch of weeks (ADR 112) (removed, ADR 142)

**Exit test:** an owner drags Standing onto the timeline, drops Pinning on top of it, and the two run side by side over the same two weeks. Lengthening the stretch moves both and pushes everything after it. Taking Pinning off changes no dates. A coach opening a class that week reads both themes. Deleting a track that classes follow moves those classes back to the default track instead of refusing. **Migration `0035`, one new column, one new procedure.**

- **L.1 The sequence unit is the slot, not the row.** **DONE.** `curriculum_block` gains `slot_id NOT NULL`, backfilled to each row's own id; rows sharing one are a stretch carrying identical dates. No new table, so the isolation policy and the four grants are unchanged, and a unique index on `(slot_id, template_id)` refuses the same block twice on one stretch. A child table was the tidier drawing and was rejected as a second policy, second grants and invented ids to hold what one column holds. Grouping by `starts_on` needs no migration at all and was rejected because a slot's key would change on every ripple, and the screen animates placements by id. Spec: **O13.**
- **L.2 `packages/domain` gains a constant and no rule.** **DONE.** Third wave running. A slot _is_ `Placement`, so the router groups rows before the rules see them and `rippleFrom`, `insertPlacement`, `removePlacement`, `movePlacement`, `placementForDate` and `editableFloor` are byte-identical. The one edit is `MAX_SLOT_BLOCKS = 10`.
- **L.3 The blocks on a stretch share its length.** **DONE.** Per-block lengths inside a slot were weighed and dropped: the moment two blocks in one slot end on different days, the slot is no longer a point in a sequence and the ripple, the settled line and the drop index all lose their meaning. A block that needs its own run of weeks goes on its own stretch. The cost is real and is the price of keeping ADR 104's model.
- **L.4 Columns, not stacked rows.** **DONE.** The owner's call: the rail is wide and a stretch is short. `repeat(auto-fit, minmax(9rem, 1fr))` reads as "these run at the same time", wraps by itself past what the width fits, and needs no separate phone layout. Two drop targets share one rail, separated by a 12px band at each card edge so the insert line stays reachable; a full stretch, or one already teaching the dragged block, refuses to be a target and the drop falls back to an insert.
- **L.5 Two removals, two procedures.** **DONE.** `unplace` keeps its name and takes the slot: the whole stretch goes and the plan ripples. `removeTheme` takes one row, changes no dates and refuses the last block on a stretch. One procedure guessing from a count was rejected, because two user actions reading the same id is how a mis-click deletes a fortnight. The per-block remove button only appears on a stretch teaching more than one.
- **L.6 Deleting a track detaches its classes.** **DONE.** Reverses ADR 111 §6's refusal, which fired in exactly the state a gym is in when it wants the track gone. Delete now nulls `class_template.curriculum_track_id` for every class that followed it and reports the count; nothing is orphaned because an unassigned class already reads the default track. The default track still refuses, since it is the fallback. The control moves out of the rename dialog onto the chip row.

**Series verify:** typecheck 17/17 · lint clean on every package touched · `next build` green · five router cases added over PGlite (two blocks run over the same weeks and both count as used; a resize keeps one row of dates for the slot and pushes the next stretch; the same block twice and an eleventh block both refuse; dropping one theme moves no dates and the last one refuses; a class reads every theme running that week), plus the track-delete case rewritten from "refuses" to "detaches" and every `plan[].theme` assertion moved to `plan[].themes`. **The vitest suites were not run**, per the session rule: run `pnpm test`. Migration `0035` was replayed on a throwaway PGlite (backfill to the row's own id, `NOT NULL` holds, both indexes present, a second block on a slot accepted and a duplicate rejected), then **applied to Neon** 2026-08-30 — 36 rows, the five live placements each on their own slot, and the tenant seam re-checked under `SET LOCAL ROLE matops_app` (own rows readable, a foreign id reading zero, a second block on a slot accepted, a duplicate refused). **Nothing was looked at in a browser.**

### v5.9 — Many curriculums, one library (ADR 111) (removed, ADR 142)

**Exit test:** an owner opens Schedule → Curriculum, adds a track called No-gi, drags blocks from the same library onto its timeline, and the Fundamentals plan does not move a day. They point the No-gi class template at it, open a No-gi class, and read the No-gi theme while a same-day Fundamentals class reads its own. **Migration `0034`, one new table, two new columns, three new procedures.**

- **K.1 A track is a table, because something points at it.** **DONE.** ADR 107 put categories in a `text` column and named the upgrade path: a foreign key once something references the value. `class_template` references a track, so a string would live in two tables and a rename would match on it. `curriculum_track(id, academy_id, name, is_default)` with the standard grant, RLS flag and isolation policy, plus a partial unique index keeping one default per academy. Spec: **O13.**
- **K.2 `packages/domain` gains a constant and no rule.** **DONE.** Every sequence function already works over a plain sorted list, so filtering that list by track _is_ the feature: `rippleFrom`, `movePlacement`, `editableFloor` and `placementForDate` are untouched, and settled / running / draft is now decided inside a track. Writing a "which track" helper for `templateTrackId ?? defaultTrackId` would have been a file holding a `??`.
- **K.3 A class picks its track through its template, and that rewrites no class.** **DONE.** `class_template.curriculum_track_id`, nullable, read at request time and never copied onto a class row, so re-pointing a template needs no backfill. It is deliberately absent from `templateContentChanged`, with a comment saying why: adding it there would cancel and re-materialize every future class for a change that alters none of them. The `discipline` enum was weighed and rejected, since `bjj` cannot be both Fundamentals and Advanced.
- **K.4 The default track is created where the academy is.** **DONE.** Better Auth's `afterCreateOrganization` hook, beside the member-activation write already there, so no procedure lazily creates a row — which matters because the board is server-prefetched and a query that writes is not a query. Migration `0034` does the same for every existing **organization**, not just those with placements, so a gym with a library and an empty timeline still has somewhere to drop the first block. The test harness and the demo seed both got the same row, since both insert organizations directly.
- **K.5 Chips, not columns.** **DONE.** Side-by-side tracks against one shared week rail were weighed and dropped: N columns, cross-column drag and a horizontal scroll on a phone, roughly doubling the wave's UI work to show what an owner reads one track at a time. The library is shared, so `used` and `lastEndsOn` are counted across **every** track and the card names them — otherwise a block placed only in No-gi reads as unused from Fundamentals and the delete guard lets it go.

**Series verify:** typecheck 17/17 · `pnpm -F @matops/nextjs lint` and the five package lints clean · `next build` green · five router cases added over PGlite (a ripple in one track leaves the other alone; a block used in another track still refuses deletion and names the track; two same-day classes read their own tracks and an unassigned template falls back to the default; the default track and a track classes follow both refuse deletion; a student is refused every track write and another academy sees only its own). _(v6.0, ADR 112 replaced the track-follow refusal with a detach.)_ **The vitest suites were not run**, per the session rule: run `pnpm test`. Migration `0034` was replayed on a throwaway PGlite against a copy of the live shape (backfill correct, `NOT NULL` holds, the one-default index rejects a second default), then **applied to Neon** 2026-08-29 — 35 rows, RLS policy, grants, indexes and the tenant seam all verified live. **Nothing was looked at in a browser.**

### v5.8 — The theme on a class, with a student switch (ADR 110) (removed, ADR 142)

**Exit test:** a coach opens a class in the current block from Schedule, the dashboard or Attendance and reads the week's theme and its notes above the roster. A student sees nothing until the owner ticks one box on Schedule → Curriculum, and then sees the theme without the notes. **Migration `0033`, one boolean, one new procedure.**

- **J.1 Five slices built a planner nothing read back.** **DONE.** `curriculum.forDate` shipped tested in v5.2 with **zero callers**, which is the failure the curriculum plan's §7 opens with: _"A curriculum page in a nav menu is a dead curriculum."_ `curriculum.forClass` puts the theme where the coach already stands. Spec: **O13**, **S5.**
- **J.2 A block spans weeks, so it is a lookup and not a column.** **DONE.** Every class in a week shares one theme, so there is no `class.curriculum_block_id`, no backfill and no write path to keep in step when ADR 109 lets a running block move; the theme is derived from the class's date on every read. It also belongs on the class **detail** rather than a week list, which would print the same line down fifteen rows.
- **J.3 A class id, not a date, and null is the only refusal.** **DONE.** The server owns both the class's instant and the academy zone, and `dayKey()` takes no zone, so a client cannot tell which day a 22:00 class falls on in the gym's zone; one day out at a block boundary names the wrong week. The gate lives inside one `enrolledProcedure`: staff get theme + notes, an active member of an academy with the switch on gets the theme with `notes: null`, everyone else and any uncovered class gets `null`. Never a throw, so a pending member gets a class screen without a theme rather than a broken panel, and all three call sites are one `if`.
- **J.4 The flag rides the `useAcademy()` seam.** **DONE.** `organization` already carries the per-academy settings every role reads, handed to both clients by `academy.current` (ADR 74), so no screen makes an extra request and `academy.updateSettings` already has the right tier. **Default off**, per C.9: nothing written while only staff could read it goes student-visible on deploy day.
- **J.5 The switch lives with the job.** **DONE.** ADR 63's rule puts it on **Schedule → Curriculum**, owner-only, next to the plan it governs, not in Settings. Students get the theme and **never** the notes, whatever the setting: the notes are the coach's lesson plan (plan doc §8) and the raw material C.6 needs.

**Series verify:** typecheck and lint clean across db, validators, domain, api, nextjs and expo · four router cases added over PGlite (instructor sees the notes, student sees nothing while off, student sees theme-not-notes while on, a class no block covers is null). Migration `0033` replayed on a throwaway PGlite, then **applied to Neon** (2026-08-29, 34 rows in `drizzle.__drizzle_migrations`, the one live academy defaulting to off). **The vitest suites were not run**, per the session rule: run `pnpm test`. **Nothing was looked at in a browser.**

### v5.7 — The running block is editable (ADR 109) (removed, ADR 142)

**Exit test:** the block covering today carries the same row of controls as a draft - grip, `− n +`, both arrows, edit and remove - and shortening it pulls the rest of the plan forward with an Undo. A block that has already ended still refuses everything but a rename. **No migration.**

- **H.1 The freeze was protecting the wrong thing.** **DONE.** ADR 104 §2 froze both the ended block and half of the running one. The ended block is a record: classes were taught under it, the register says so, and C.6 will read it. The running block is not a record, it is the thing the gym argues about on a Sunday night, and "we are not doing three weeks of this after all" is the same correction as "we need another week" - 104 shipped one and refused the other. The dates a shorten pushes into the past are the plan's, not the register's; a class that was taught keeps its own row. Spec: **O13.**
- **H.2 One floor, not two.** **DONE.** The domain already had `firstEditableIndex` (the first block that has not ended) and `firstDraftIndex` (that, plus one when it is running), and the router used the draft floor for every guard. `editableFloor` is the first clamped to `placements.length` when everything has run, which is the number the guard wants, and every server guard now uses it, so **settled is the only refusal**: `resize` no longer blocks a shorten, `move` and `unplace` no longer block the running block, and `place` allows a drop ahead of it. `firstDraftIndex` stays, unused by the router, as the honest name for a different question.
- **H.3 The screen loses its special case, and a button.** **DONE.** `board` returns `firstEditableIndex`, the placed card branches on `settled` alone, and the resize handle's floor is 1 for everything. The dedicated **"Still on this, 1 more week"** button added the day before is **removed**: it existed because the running block's only control was a bare `+` beside a dead `−`, and with the full row back it would be a second control doing what `+` does, on the card that already carries the most. The brand border, shadow and dot still say which block is running.
- **H.4 Undo is what makes it safe.** **DONE.** Shortening a long running block re-dates its tail backwards and can settle a block that was a draft a moment ago. Every one of these mutations already raises a toast naming what moved with an **Undo** that restores the previous dates in one write, which is the rule ADR 104 wrote for exactly this.

**Series verify:** typecheck and lint clean across domain, api and nextjs · the loosened rules exercised with `node --experimental-strip-types`: a running block shrunk (still covers today, tail pulled to a Monday), removed (successor takes its Monday and becomes running) and reordered, each checked for state, contiguity and Monday alignment, plus a settled block still under the floor. Router cases rewritten from "refuses" to "allows", with the settled refusals kept and one added for `move`. **The vitest suites were not run**, per the session rule: run `pnpm test`. **Nothing was looked at in a browser.**

### v5.6 — The curriculum week starts on Monday (ADR 108) (removed, ADR 142)

**Exit test:** every row on the Curriculum timeline runs Monday to Sunday and lines up with the week number beside it, and a block placed on a Saturday opens on the Monday of that week rather than on Saturday. **Migration `0032`, a data shift, no schema change.**

- **G.1 The rail drew weeks that were not weeks.** **DONE.** The anchor was `min(today, first block start)`, any weekday, while the `w35` labels beside those rows came from `isoWeek()`, which is Monday-based, so the rows and their own labels disagreed. `mondayOf()` on the anchor fixed it and touched no data. Spec: **O13.**
- **G.2 One function is the whole placement rule.** **DONE.** Every placement runs whole weeks and each start is the previous end plus a day, so a chain that starts on a Monday stays on Mondays for ever; the only place a weekday enters is `nextStart`, which now returns the later of `mondayOf(today)` and the day after the last block. `mondayOf(today)`, not next Monday, because the week you are in is the week you are teaching, which is what the old rule did too. Taking the later of the two also means a new block can never open before the block it follows, which matters while unaligned rows exist. `rippleFrom`, `insertPlacement`, `movePlacement` and `removePlacement` needed no change.
- **G.3 The past moves, once.** **DONE.** Migration `0032` shifts every row of an academy back by the offset of its earliest block from that block's Monday. A uniform shift is enough because the chain is already contiguous and whole-week, and it cannot make two rows cross. This rewrites settled blocks by up to six days, breaking ADR 104 §2 deliberately and once: the feature is a day old and in an unpriced pilot, and the alternative is a plan permanently split between an unaligned head and an aligned tail.
- **G.4 The curriculum screen joins the motion and icon vocabulary.** **DONE.** The screen's nine custom buttons had `hover:bg-muted` and nothing else: no keyboard focus indicator anywhere, and none of the press feedback ADR 101/103 established. Shared `PRESS` and `FOCUS` recipes now carry `active:scale-[0.96]` and `focus-visible:ring-[3px]` across all of them. The text glyphs `⠿ − + ↑ ↓ ✕` became SVG icons at the app's 1.5px stroke. Settled blocks lost `border-dashed`, which means cancelled, gap or empty everywhere else in this app, for a muted wash. The now-line gained the date chip the O2 week grid already draws. The running block's bare `+` became **"Still on this, 1 more week"**, which the UX draft calls the point of the feature, and its resize handle now shows `cursor-s-resize` so the extend-only rule is stated before it is hit rather than after.

**Series verify:** typecheck and lint clean across domain, api and nextjs · the date rules exercised with `node --experimental-strip-types` (seven weekdays onto one Monday, month and year-end crossings, the empty, running, lapsed and never-go-backwards branches of `nextStart`, and a two-block chain landing all-Monday). Migration `0032` replayed on a throwaway PGlite over one deliberately unaligned academy and one already aligned, checking every row lands Mon..Sun and the chain stays contiguous, then **applied to Neon** (2026-08-29, 33 rows in `drizzle.__drizzle_migrations`; the four `seed_org_alma` rows shifted 4 days from Friday to Monday and re-checked live for Mon..Sun, contiguity and spans still matching `weeks`). **The vitest suites were not run**, per the session rule: run `pnpm test`. **Nothing was looked at in a browser** (the extension failed to open a tab), so the polish pass has been read from the code, never watched.

### v5.5 — Block categories (ADR 107) (removed, ADR 142)

**Exit test:** an instructor writing a block picks "Guard" from a list or types "Leg locks" to make a new category, and the library draws each group with its count and folds it shut with one press. Typing "guard" where "Guard" exists files under the existing one. **Migration `0031`, one nullable column, no new procedure.**

- **F.1 A flat list does not survive sixty blocks.** **DONE.** Fine at six, unusable at the size a gym reaches after a year of teaching. `groupByCategory` in `packages/domain` returns the groups in name order with the uncategorised group **last** and the blocks sorted inside each, because "where does an uncategorised block go" is a rule, not a render detail. The rail draws each group as the `Collapsible` ADR 102 added, **closed by default**, with the count and a chevron rotating on `rotate` alone. **A library where nothing has a category draws no headers at all**, so a gym with six blocks keeps the plain list. Spec: **O13.**
- **F.2 A column, not a table.** **DONE.** A `curriculum_category` table was weighed and rejected: a category here has no colour, no description, no deliberate order and nothing points at it but the block, so a table would add a migration, four procedures and a decision about orphaned blocks, all to hold a string. It also matches the ask exactly, since "set category or create new one" **is** typing a name in the block form. The upgrade path is named in the ADR: if a category needs an order or a colour, the column becomes a foreign key.
- **F.3 Two spellings of one category is the failure mode.** **DONE.** Free text gets a gym to "Guard" and "guard" within a week. `canonicalCategory(input, existing)` stores a case-insensitive match under the **existing** spelling and only a genuinely new name as typed; the server runs it on every create and update against the academy's own list, and an update excludes the block being saved, so renaming the last block in a category can still rename it. The form offers what exists as a **dropdown** (the app's own `Select`, as the template form uses) with "No category" and a final **New category…** that reveals a text box, so picking is the default act and creating a deliberate one. A native `<datalist>` was tried and removed: it cannot be styled, so it drew a pale system popup on the dark form, and it **filters as you type** rather than offering the list, which is the opposite of what a picker is for.
- **F.4 Groups start closed, for the session.** **DONE.** Categories exist because sixty blocks in one column is unreadable, and opening every group by default hands back that column with headings in it; closed, the rail is a short list of names and counts, which is the thing worth scanning. What is opened is remembered for the session and not saved, because opening a category is a two-minute act and persisting it would need a store this screen does not otherwise have.

**Series verify:** typecheck and lint clean across domain, validators, db, api and nextjs · `next build` green · the three new pure rules exercised with `node --experimental-strip-types` (an existing spelling reused, a new name kept, blank meaning none, one name per category whatever the case, groups ordered with the uncategorised last, and an empty library). Migration `0031` replayed on a throwaway PGlite, then **applied to Neon**, 32 rows in `drizzle.__drizzle_migrations`. Two router cases added over PGlite. **The vitest suites were not run**, per the session rule: run `pnpm test`. **Nothing was looked at in a browser.** Still to walk: a collapsed group under a finger, and whether the datalist offers itself usefully on a phone keyboard.

### v5.4 — The timeline is a run of weeks (ADR 106) (removed, ADR 142)

**Exit test:** an academy with nothing planned opens Curriculum and sees sixteen empty weeks with the week numbers down the side. Dragging a block from the library opens a gap under the cursor; dragging a placed block's bottom edge stretches it and slides everything below as you pull; dragging its grip shuffles it past its neighbours. Nothing is written until the pointer comes up. **No migration, no procedure, no new dependency.** Built against the published "Curriculum Blocks" prototype.

- **E.1 There was nowhere to aim.** **DONE.** ADR 105's track was only as tall as the plan, so an empty academy got a dashed box and a three-block plan got six weeks of page. The track is a **week grid** that always draws: from the plan's anchor for `max(planned + 6, 16)` weeks, a hairline at every week boundary, week number and month on the rail. The blank tail is what makes "drop at the end" a real target rather than a one-pixel edge. Spec: **O13.**
- **E.2 HTML5 drag could not do the job.** **DONE.** It never fires from a finger, and `dragover` hands you a drop target rather than a live delta, so resizing by an edge was not expressible in it at all. The screen moved to **pointer events** with `setPointerCapture` and `touch-action: none` on the three grab targets, which is what the prototype uses: one path for mouse, trackpad, pen and finger, and the delta a resize needs comes free.
- **E.3 One preview, three grabs, no new dependency.** **DONE.** Each drag calls the domain function the buttons already used (`insertPlacement`, `movePlacement`, `rippleFrom`), puts the result in one `preview` state, and the timeline renders `preview ?? plan`. The page ripples live under the cursor with every card animating on `translate` and `height`, and **the query cache is not touched until release**, when the mutation runs its own optimistic update, so there is no flash between preview and write. The hard part of a drag library is deciding what the list looks like mid-drag, and this feature has had a pure function for that since ADR 104. Spec: **O13.**
- **E.4 The floors did not move.** **DONE.** A drop is still clamped to `firstDraftIndex`, a settled block has no grip and no handle, and the running block's handle cannot go below its current length. Enforced in the browser and again on the server, unchanged.
- **E.5 The keyboard path grew.** **DONE.** The stepper, the arrows and Add to plan all stay, and the resize handle is a `role="slider"` with `aria-valuenow` that takes the arrow keys. Pointer events cover touch now, so the buttons are no longer the touch fallback; they are the keyboard path and the one that says out loud what it does.
- **E.6 The card layout is the prototype's.** **DONE.** Grip, body and controls in a row with the resize bar across the bottom, which fits a one-week block at 68px a week where the previous stacked layout needed 98. `monthShortFmt` joins `~/lib/format.ts` for the rail.

- **E.7 A row was mostly empty card.** **DONE.** Height is duration, so a two-week block is 126px tall and drew a theme, a date line and three inches of nothing. The block's **notes** now fill the row and clip, which puts v1's lesson plan (the curriculum plan's §8) where the coach looks; a one-week block leaves them out rather than showing a sliced line. **Both cards gained an edit button**, a `PencilIcon` beside the library card's delete and beside the plan row's stepper, opening the same dialog on the same block; a settled row carries that one control and nothing else, since a past block's name can be corrected even though its dates cannot. A clickable title was tried first and dropped: a hidden affordance on a card that already has a grip, a resize edge and four buttons. Spec: **O13.**

- **E.8 The running row was a third kind of card.** **DONE.** It carried a large primary **"Still on this, +1 week"** button, which ADR 104 §4 called the control the feature lived on, while every draft below it did the same arithmetic with a `− 2w +` stepper. The running row takes that stepper, with **`−` disabled**, which is the rule the server already enforces: extend yes, shorten no. One press still fixes the rest of the year, and the screen has one control set instead of two. The arrows and ✕ stay draft-only. Spec: **O13.**

**Series verify:** `pnpm -F @matops/nextjs typecheck` and `lint` clean · `next build` green · the built CSS grepped for `cursor:ns-resize`, `touch-action:none`, `cursor:grab`, `cursor:grabbing`, `transition-property:translate,height`, `border-style:dashed`, `white-space:pre-line`, `line-clamp:2` and the handle's hover width, all present. **Nothing was looked at in a browser**, the fifth session with no tab. The drag has been reasoned about, not watched. Still to walk: a resize crossing several weeks, a reorder dragged over a settled block, a drop past the end of the plan, and the whole screen under a finger.

### v5.3 — A block library and a drop-target timeline (ADR 105) (removed, ADR 142)

**Exit test:** an instructor writes "closed guard" once, drags it onto the plan in September and again in February, and both are the same block. Dropping one in the middle pushes everything after it down, dropping onto a week that has already run is refused, and every drop, move and removal can be undone in one press. **Migrations `0029` and `0030`, one new table, one changed table, the screen rewritten.** Reverses ADR 104 §3's "buttons before drag", at the owner's request.

- **D.1 A block stopped being the thing you scheduled.** **DONE.** ADR 104 made one row both the theme and its place in the year, so writing the same theme twice meant typing it twice and the two knew nothing about each other. `curriculum_block_template` is the library (theme, notes, `default_weeks`, no dates) and `curriculum_block` is a placement (`template_id` plus the dates), which is the `class_template` to `class` relationship this repo already has. `weeks` on both is not a duplicate: the library holds how long a theme usually runs, the placement holds how long it runs this time. Spec: **O13.**
- **D.2 Reference, not a copy.** **DONE.** A placement reads its theme through `template_id`, so renaming a block renames it everywhere it appears, past blocks included. That does not reopen ADR 104 §2: 104 froze **dates**, because a date decides which classes fall inside a block; a label is not a record of what happened, and C.2's taught line is the thing that will hold that. The cost is that a block on the plan cannot be deleted, and the server says how many times it is used.
- **D.3 The drag, over the same mutations 104 built.** **DONE.** No dependency added: native HTML5 `draggable` plus one `dragover` handler on the timeline, against a drag library at roughly 40kB for a screen one person opens twice a month (ADR 90's argument). The timeline already knows every card's top and height, so the handler reads the pointer's Y against that layout, picks the first card whose midpoint it is above, clamps to `firstDraftIndex` and draws one violet line. Only `move` changed shape, from a delta of plus or minus one to an absolute `toIndex`. Spec: **O13.**
- **D.4 The buttons are not a fallback.** **DONE.** HTML5 drag events do not fire on touch, so on a phone the drag does not exist. **Add to plan** on every library card, the steppers and the up and down arrows are the whole feature for touch and for the keyboard.
- **D.5 Everything on the plan is undoable.** **DONE.** Taking a block off no longer destroys anything, so its `ConfirmDialog` became a toast with **Undo** that puts it back at the index it came from, which is a lighter thing to press twenty times while planning a term. The confirm stays on deleting a block from the library, the only destructive action left. Placing, moving and resizing all apply the matching domain function to the query cache before the request leaves, so all three animate at once.
- **D.6 Two migrations, because `drizzle-kit generate` needs a terminal.** **DONE.** It asks interactively whether a dropped and an added column are a rename, and refuses to run without a TTY. `0029` creates the library, adds a **nullable** `template_id` and backfills one template per distinct `(academy_id, theme)`, so two placements of one theme collapse into one library entry; `0030` drops the copies and sets `template_id NOT NULL`. Proved on a throwaway PGlite with three rows across two academies before it was run for real.

**Series verify:** typecheck green across domain, validators, db, api and nextjs · lint clean in all five · `next build` green · the pure rules exercised directly with `node --experimental-strip-types` (insert at every position, insert past the end, insert into an empty plan, remove and close the gap, move across several positions in both directions, a move round trip proving Undo restores every date, the uneven-length reorder, the clamps and the draft floor). Migrations `0029` and `0030` **applied to Neon**, 31 rows in `drizzle.__drizzle_migrations`, both tables RLS-enabled, and the one real block written through the v5.2 screen survived the backfill with its notes. **The vitest suites were not run**, per the session rule: run `pnpm test`. **Nothing was looked at in a browser**, the fifth session with no tab. Still to walk: the drop line tracking the cursor, a drag over a 52-week plan, whether a drop reads correctly when the pointer is over a settled block, and the library rail at `lg` against a long plan.

### v5.2 — Curriculum blocks as a timeline (ADR 104) (removed, ADR 142)

**Exit test:** an owner opens Schedule → Curriculum, sees the gym's plan as a column where a block's height is its length, presses **+** on the block running now, and every block after it slides down with one line saying what moved and an **Undo**. Blocks that already ran do not move. **Migration `0028`, one new table, one new router, one new sub-tab.** Un-parks the curriculum planner.

- **C.1 The sequence rule, first.** **DONE.** `packages/domain/src/curriculum.ts` beside `grid.ts`, written before the migration per delivery.md §5: `rippleFrom` re-dates the tail end to end and returns everything before the index by reference; `moveBlock` reorders and ripples from the **position's** start rather than the moved block's, so a reorder never changes when the plan begins; `blockState` / `firstEditableIndex` draw the settled / running / draft line; `nextStart` puts a new block the day after the plan ends; `blockForDate` is the plan doc's rule, overlaps resolving to the most recently created; `isoWeek` numbers the rail. 30 cases in `packages/domain/test/curriculum.test.ts`. Spec: **O13.**
- **C.1 The table.** **DONE.** Migration `0028`: `curriculum_block(id, academy_id, starts_on date, ends_on date, weeks int, theme, notes, created_at, updated_at)`, one index on `(academy_id, starts_on)`, plus the grant, `ENABLE ROW LEVEL SECURITY` and the standard isolation policy copied from `0006`. `rls-coverage.test.ts` picks it up on its own, because it asks Postgres for every table with an `academy_id` column. **Applied to Neon 2026-08-28**, with the policy, the index and the grants verified live.
- **C.1 The router.** **DONE.** `list` (blocks plus `today` in the **academy** zone, so the browser never decides what is settled), `forDate`, `create`, `update`, `resize`, `move`, `delete`, all `staffProcedure`. Each mutation re-derives today, refuses a settled block, refuses to shorten the running one, and writes the recomputed tail inside the request's own tenant transaction, so a half-applied ripple cannot exist. `resize` returns `previousWeeks` so Undo needs no second mutation. Ten cases in `packages/api/test/curriculum.test.ts` over PGlite, including a student `FORBIDDEN` on every write and another academy seeing nothing.
- **C.1 The screen.** **DONE.** A third tab on Schedule, so no new route and no new row in the route access table. Blocks are positioned from their real dates at 14px a day, so height is duration and a gap in the data draws as a gap; the rail carries week numbers and month labels; the brand now-line is the one the week grid draws. The running block carries **"Still on this, +1 week"** and nothing else; a draft carries `− n +`, move up, move down and delete; a settled block carries no control at all. The browser runs the same `rippleFrom` over its cache before the request leaves, so the cards slide on press and roll back on an error, animating `top` and `height` at 300ms on the project easing, off under `prefers-reduced-motion`. Spec: **O13.**
- **C.1b The theme on the class detail modal.** **NOT DONE.** `curriculum.forDate` exists and is tested; nothing calls it yet. Until it does, the plan lives on a tab, which the curriculum plan's §7 names as the way this feature dies.
- **C.2 The taught line.** **NOT DONE.** Deliberately out of this slice.

**Series verify:** `pnpm typecheck` green across domain, validators, db, api and nextjs · `pnpm -F @matops/nextjs lint`, `-F @matops/api lint` and `-F @matops/domain lint` clean · `next build` green · the pure rules were exercised directly with `node --experimental-strip-types` (ripple forward and back, a reorder in both directions, an uneven reorder, the year-end date roll, `nextStart` on an empty and an expired plan, the ISO week rule and the `RangeError` guards). **The vitest suites were not run**, per the session rule: run `pnpm test`. **Nothing was looked at in a browser**, the fourth session with no tab to attach to. Still to walk: a 1-week block's card at 98px, whether a 52-week plan is usable as one long scroll, the slide on a real ripple, and the toast's Undo.

### v5.1 — The referrals screen joins the motion vocabulary (ADR 103) (removed, ADR 142)

**Exit test:** the two ADR 102 patterns have no unconverted call site left, the chip that opens the referral dialog answers a press, and the placeholder uses the screen's rhythm. **No migration, no procedure, no new dependency.** The ADR 101 / 102 design pass run over O9.

- **X.1 Two controls resized under the cursor.** **DONE.** The dialog's save button swapped to "Saving…" and its disclosure swapped "View history" for "Hide history", the exact pair ADR 102 §3/§4 replaced elsewhere. `busy={pending}` with one constant label, and a constant "History" plus a rotating chevron. Spec: **O9.**
- **X.2 The history appeared in one frame inside a box that then grew.** **DONE.** `showHistory && <ReferralHistory/>` mounted the whole timeline at once. It is a `Collapsible` now; Radix still unmounts closed content so a collapsed panel fires no query (parity), and `CollapsibleTrigger asChild` replaces a hand-written `aria-expanded`. Spec: **O9.**
- **X.3 The screen had no motion.** **DONE.** Everything drew in one frame. Three `ENTER` chunks 100ms apart: summary and search, the credited board, the uncredited list. No `RESOLVE` — one query, one skeleton, and the body's own `ENTER` covers the swap. Spec: unchanged.
- **X.4 Everything was 16px apart, and the skeleton disagreed with the screen.** **DONE.** One `gap-8` held all three blocks (ADR 102 §7's finding); `gap-10` now, with the summary and its search row at `gap-6` as one thought. `SkeletonReferralsBody` was still `gap-8` with those two as loose siblings, so the swap moved things; it mirrors the grouping. Spec: **§3 loading states.**
- **X.5 The most-pressed control answered nothing.** **DONE.** A student chip is the only route to the dialog for anyone already credited and carried `transition-colors` alone. `active:scale-[0.96]` on the chip (208px wide, so about 8px of travel), colour and a focus ring only on the full-width uncredited rows, which ADR 101 §6 calls a lurch. Both were also missing the focus ring. Spec: unchanged.
- **X.6 A tooltip was doing an accessible name's job, and two targets were too small.** **DONE.** The chip's `title` never appeared on touch and left a screen reader hearing only the name; it is an `aria-label`. The 30px chips and the 20px "Show removed students" label take `min-h-11 sm:min-h-0`, the floor `Button`'s `sm` size has used since ADR 59. Spec: unchanged.

**Series verify:** `pnpm -F @matops/nextjs typecheck` and `lint` clean · `next build` green · the built CSS was grepped for `transition-property:background-color,border-color,scale`, `.active\:scale-\[0\.96\]:active{scale:.96}`, `min-height:calc(var(--spacing)*11)` with its `sm` reset, `animate-collapsible-down`, `transition-property:rotate` and `animation-delay:.2s`, and to confirm `motion-reduce:active:scale-100` sits inside the `prefers-reduced-motion` query. **Nothing was looked at in a browser:** the tooling had no tab to attach to and failed on every attempt, the third session running. Still to walk: the collapsible at 10% speed, the chip press, the three-step entrance, and whether a 44px chip row eats the card on a phone.

### v5.0 — The coaches screen stops jumping (ADR 102)

**Exit test:** changing the window replaces the figures in place instead of collapsing the page, expanding a coach animates instead of snapping 700px open, and a button in flight keeps its width. **No migration, no procedure.** The same design pass as v4.9, this one measured in a browser against the seeded demo academy.

- **W.1 The window tabs threw the page 1100px and back.** **DONE.** Measured on the first click of "Last month": content 2507px → 1396px → 2308px in ~680ms, five real cards → three skeletons → five, the range eyebrow blanking out, and the scroll position clamped mid-transition. `placeholderData: keepPreviousData` on `stats.coaches`, `stats.coach` and the per-card detail; the block dims to 60% while `isPlaceholderData`, which is the static cue. Nothing in the app used `placeholderData` before. Spec: **O10.**
- **W.2 Expanding a coach snapped, and revealed an unbounded list.** **DONE.** Measured 157px → 856px instantly, the next card jumping from y=471 to y=1170. New `packages/ui/src/collapsible.tsx` wraps Radix `Collapsible` (already in the tree, and `tw-animate-css` already ships its keyframes). `breakdown.recent` was every led class in the window, 18 rows on a month and roughly triple on 90 days; it shows 8 and names the rest, the cap the dashboard's drifting list uses. Spec: **O10.**
- **W.3 The toggle resized under the cursor.** **DONE.** 100px → 132px as "Breakdown" became "Hide breakdown". One constant label plus a chevron rotating on `rotate` alone; `CollapsibleTrigger asChild` brings `aria-expanded` with it. The chevron is a hand-rolled SVG beside the existing `MoreIcon`, since `@radix-ui/react-icons` is a dependency of `@matops/ui`, not of the app. Spec: unchanged.
- **W.4 Three in-flight treatments on one screen.** **DONE.** Two label swaps and two prepended spinners, all of which resized the control just pressed. `Button` takes **`busy`**: the label holds its box (`display: contents` + `visibility: hidden`) and the spinner sits over it. `AlertDialogAction` renders a real `Button`, so every `ConfirmDialog` in the app inherits it. Web-only and optional, so `button-variants.ts` and the native twin are untouched (ADR 32). Spec: unchanged.
- **W.5 `CopyButton` hard-swapped its icon.** **DONE.** Both icons in a one-cell grid, cross-fading on `cubic-bezier(0.2, 0, 0, 1)`, scale `0.25`→`1`, opacity `0`→`1`, blur `4px`→`0`; both labels stack the same way so the button stops jumping, with `aria-hidden` on the inactive one. Reaches every screen that copies a value. Spec: unchanged.
- **W.6 Violet was doing a data job, and everything was 16px apart.** **DONE.** The weekday and per-week bars were `bg-brand/70`, twelve of them in one card, against design.md §1.1; they are `bg-muted-foreground/40`. One `gap-4` had held the requests block, the tabs, five cards and the whole Staff section (measured 16px between the last card and the Staff heading); three blocks at `gap-10` now. `SectionHeading`'s `count` badge replaces plain-text parentheses, and ADR 101's `ENTER` / `RESOLVE` moved into `primitives.tsx` so both screens share one motion vocabulary. Spec: **O10.**
- **W.7 Two skeletons that were not the screen.** **DONE.** `SkeletonBreakdown` omitted the tallest of the panel's three blocks (the 18-row one). `CoachesSkeleton` drew two toggled cards plus the entire owner-only Staff section, which an instructor never sees; it draws the header, the tab row and one card, the same fix as ADR 101 §1. Spec: **§3 loading states amended.**

**Series verify:** typecheck 17/17 · `pnpm -F @matops/nextjs lint` and `-F @matops/ui lint` clean · `next build` green, 23 routes still `◐` Partial Prerender · the built CSS was grepped for `transition-property:rotate`, `transition-property:opacity,scale,filter`, `.contents{display:contents}`, `scale-25`, `blur-[4px]`, `animate-collapsible-down`/`-up`, `bg-muted-foreground/40` and `cubic-bezier(.2,0,0,1)`, and to confirm `tw-animate-css`'s `animation-delay` rule lands after Tailwind's `transition-delay` one so the stagger staggers. **The findings were measured live; the fixes were not.** Mid-session the browser tooling stopped hydrating the app on every page. **Stashing the whole working tree and rebuilding from `HEAD` reproduced it exactly**, in `next dev` and `next start`, so it is the environment and not the change. Still to walk: the collapsible at 10% speed, the icon cross-fade, a busy button holding its width, and `bg-muted-foreground/40` on the black theme.

### v4.9 — The dashboard uses its width (ADR 101)

**Exit test:** an owner's first paint is never a placeholder for the student home, the "needs you" queue is the same object in all three of its states, and Insights sits beside the day block on a wide screen instead of below the fold. **No migration, no procedure, one spec bullet dropped.** A design pass, not a bug report.

- **X.1 The cold-load skeleton was the wrong screen.** **DONE.** `(app)/page.tsx` serves an owner and a student from one route, and its Suspense fallback drew `SkeletonClassDays`, the student home's card rows. The role cannot be known at fallback time without hoisting the await above the boundary, which is what ADR 89 and ADR 91 worked to avoid, so `HomeSkeleton` now draws only the header both screens share. Each screen paints its own body skeletons on mount. Spec: **§3 loading states amended.**
- **X.2 The instrument panel is built.** **DONE.** `design.md` §2 defined the strip; the code drew three unrelated silhouettes in one slot (bare cells filled, a dashed rounded box when clear, an `EmptyState` on first run), and `bg-grid-small` appeared exactly once in the app. `Panel` / `panelCell` / `PanelNotice` in `_components/primitives.tsx` are that shape, every state fills it, and `SkeletonQueue` is built from the same exports so it cannot drift. Spec: **O1.**
- **X.3 A right rail on `lg`.** **DONE.** Four full-width sections in a 1088px column put the gym's numbers below the fold. The day block and "who's drifting" take the main column, Insights takes a 20rem rail, and the queue strip stays full width. The Insights stats moved from `flex flex-wrap` to a grid, one column inside the rail. Spec: **O1.**
- **X.4 Quick actions deleted.** **DONE.** A section with its own rule for two links the sidebar already carries, one of which is the first queue tile whenever it matters. The header said "This week" over a today-scoped block; it says "Dashboard" now, matching every other screen. Spec: **O1.**
- **X.5 The clock ticks, the title truncates.** **DONE.** `week-grid.tsx` had a one-minute interval and the dashboard did not, so a tab left open drew a frozen now-line and kept an ended class marked live. One `useMinuteClock()` serves both; every window that consumes it is day-aligned, so ticking never changes a query key. The day row's title got `min-w-0 truncate`, which it needed on a phone. Spec: unchanged.
- **X.6 A press does something.** **DONE.** `Button` and the queue tiles take `active:scale-[0.96]`; `transition-all` on the button became a named property list. The full-width rows deliberately do not scale. One staged entrance 100ms apart on the three blocks, a 200ms fade when data replaces a skeleton, both held still under `prefers-reduced-motion`. Spec: unchanged.

**Series verify:** typecheck 17/17 · `pnpm -F @matops/nextjs lint` clean · `next build` green, all routes still `◐` Partial Prerender · the built CSS was grepped to confirm `repeat(auto-fill,minmax(10.5rem,1fr))`, `col-span-full`, `fill-mode-backwards`, `lg:grid-cols-1` and both `active:scale` rules are emitted, with the reduced-motion override inside its media query. **Not verified: nothing was looked at in a browser.** No dev server for this app was running and sign-in needs a magic link from the server terminal. Unchecked: how the clipped hairlines land, whether `bg-background/90` over the 8px grid reads right on the black theme, whether 20rem is the right rail width, and every animation at 10% speed.

### v4.8 — Going back to a tab keeps it (ADR 100)

**Exit test:** clicking a sidebar tab you opened seconds ago paints instantly, with no skeleton and no request. **One config line, no migration, no procedure.** Reported from the production deployment, not found by a gate.

- **Y.1 `experimental.staleTimes: { dynamic: 30 }`.** **DONE.** Next 16 defaults `staleTimes.dynamic` to `0`, which is the value the client BFCache checks on a forward navigation, so a dynamic page was never reused and every tab click re-rendered on the server and re-ran that page's `prefetch()` queries: three database reads for `/members`, five for the dashboard. Spec: **§3 loading states amended.**
- **Y.2 It does not weaken freshness, it stops overriding it.** **NOTED.** The components remount and re-check React Query's own per-path `staleTime` in `packages/domain/src/freshness.ts`, whose default is the same 30 seconds. The router had been applying a stricter rule of its own on top, which is the drift ADR 87 exists to prevent. Mutations are unaffected: `invalidatedBy()` (ADR 98) still dirties the right queries and an invalidated query refetches on remount.
- **Y.3 The arc never measured a navigation.** **NOTED, and it is the lesson.** ADR 91 timed cold first-byte on twelve authed routes; ADR 89 timed a page shell reaching the browser. Neither timed a click-then-click-back, which is most of what an owner does.
- **Y.4 The chrome is still inside the layout's dynamic hole.** **NOTED, not addressed.** Checked live on four routes: the prerendered shell is the mat loader and a skeleton, with no sidebar in it, because `AuthedShell` awaits the session. That is ADR 91's shape and a cold visitor still pays it.
- **Y.5 `experimental.cachedNavigations` declined for now.** **REJECTED, with the reason.** It caches the dynamic holes themselves and is the larger win, and it is available since it requires `cacheComponents`. Not taken days before a pilot, for a problem one config value already fixes. Reach for it if 30 seconds proves too short; per-page `unstable_dynamicStaleTime` is the knob if one route needs to be tighter.

**Series verify:** `next build` green, all routes still `◐` Partial Prerender, no config warning. Next's own validation was read first: `staleTimes` and `cacheComponents` do not conflict. **Not verified:** the improvement was not clicked. Browser automation failed again (`Tab not found`), as in ADR 91. After the deploy, click Schedule → Members → Schedule and confirm the third click paints with no skeleton and issues no RSC request.

### v4.7 — Cache Components and the static shell (ADR 91)

**Exit test:** the two printed-QR landings serve a prerendered shell from the CDN instead of booting a function. **No migration, no procedure, one user-visible regression, named below.** This closes the v4.x frontend arc.

- **Z.1 `cacheComponents: true`.** **DONE.** All 23 routes build; every page route is now `◐` Partial Prerender. This changes the rendering contract for the whole app, so it is its own ADR per delivery.md §7, not an amendment. Spec: unchanged.
- **Z.2 Sixteen files split.** **DONE.** No page may read request data at its top level any more, so each became a page component returning a `<Suspense>` plus a child that awaits. The `(app)` layout took the same shape with `PageLoader` as its fallback, which is the boot state ADR 80 already specified. This is where `<Suspense>` finally earns its place: ADR 89 declined to add boundaries because the screens' own `isPending` branches drew the same skeletons, and here the build refuses without them. Spec: unchanged.
- **Z.3 `HydrateClient` can never be prerendered.** **NOTED, load bearing.** `dehydrate()` stamps `Date.now()`, so every page carrying it must read request data first. Eleven already did via `currentAcademy()`, `params` or `getSession()`. `/training` did not and now carries `await connection()`, the one line in this wave that exists for the framework rather than the product. Spec: unchanged.
- **Z.4 The cron seam lost its segment config.** **DONE, verified harmless.** `export const runtime` and `export const dynamic` are banned under the flag and came off both cron routes. Next 16 already defaults route handlers to Node, a handler taking a `NextRequest` is dynamic anyway, and `maxDuration = 60` is untouched. Both still answer with their own `CRON_SECRET is not configured` guard on a production build, per ADR 46.
- **Z.5 `/sign-in` lost its server-side redirect.** **REGRESSION, accepted and named.** A static shell paints before the session is known, so a signed-in visitor now sees the sign-in page briefly before a client-side redirect. There is no way to keep both. Accepted because nearly everyone opening `/sign-in` is signed out and gets a faster page. **Spec: §3 loading states amended** — this is the wave's user-visible change and it is the reason the plan said wave 5 touches spec.md.
- **Z.9 The new fallbacks obey ADR 80.** **FIXED after review.** The first pass used generic pulsing blocks on `/checkin`, `/join` and `/start`. Spec §3 says the basketweave mark weaves itself where there is no screen to imitate yet, and names "an invite opening" as one of those places, so all three now render `<MatLoader>` with a label. `/sign-in`'s boundary stays `null`: its page is fully drawn and only the redirect streams.
- **Z.6 The gate, measured locally.** **PASSED locally, UNPROVEN in production.** Same code built both ways: `/checkin/[academyId]` 7.6 → 4.8 ms, `/join/[token]` 5.4 → 4.3 ms, against an already-static `/privacy` floor of 1.6-2.3 ms. The local gap is small because neither page touches the database. In production those two routes answered in 173-300 ms while `/privacy` answered in 110-115 ms from the same client, and that difference is the function invocation a CDN shell skips, so the expected win is **70-170 ms of earlier first paint**. Not measured after a deploy.
- **Z.7 The twelve authed routes gained nothing.** **MEASURED, and this is the number to judge the wave by.** Dashboard, same build both ways, three warm runs: first byte 38-49 → 55-72 ms, page header 227-252 → 248-265 ms, last byte 731-752 → 738-764 ms. Marginally **slower**, inside the noise. Expected, and exactly what the plan predicted: their prerendered shell is the mat loader the layout boundary already produced, and everything below it waits on Neon.
- **Z.8 Reverting is one line.** **NOTED.** Remove the flag. The sixteen split files are valid without it and behave identically, and the cron routes do not need their segment config back. Only `/sign-in` is worth undoing alongside it, by moving `await getSession()` back to the top of the page.

**Series verify:** typecheck 17/17 · `@matops/nextjs` lint clean · `next build` green, all 23 routes prerender. Checked on a local **production** build (`next start`) against the live Neon database: eleven authed routes render 200 with real data, `/sign-in` and `/start` render correctly both signed out and signed in, and both cron routes answer with their expected guard. Timings are chunk arrivals read off the socket, median of four. Browser automation failed for the third session running, so nothing was clicked.

### v4.6 — The cheap bundle wins, and one measured no (ADR 90)

**Exit test:** wave 1 of the frontend arc is closed. Every bundle item on it is shipped, measured and rejected, or written down as an investigation with a reason. **No migration, no procedure, no screen changed.**

- **Y.1 The poster engine loads on open.** **DONE.** `poster-draw.ts` is 370 lines of canvas behind a dialog. `SchedulePoster` now `import()`s it inside the `render()` that already only ran when the dialog opened, so the button still draws instantly. `POSTER_W` / `POSTER_H` moved to a new two-line `poster-size.ts` that both sides read; `poster-draw.ts` re-exports them so nothing else changed. Spec: unchanged.
- **Y.2 The QR component loads on open.** **DONE.** `qrcode.react` sits behind a "Show QR" dialog in `invite-link-card.tsx` (`next/dynamic`, no fallback needed) and renders inline in `venue-checkin.tsx` (`next/dynamic` with a poster-sized placeholder). Spec: unchanged.
- **Y.3 The measured win, stated honestly.** **MEASURED.** `/coaches` 425 → 420 kB, `/members` 430 → 426 kB, `/schedule` 431 → 428 kB gzip. About **12 kB across three routes**. The plan guessed "tens of kB on two routes". Four other routes moved 1 kB either way, which is chunk-graph noise.
- **Y.4 `preload: false` on `Geist_Mono`.** **DONE.** One argument in `app/layout.tsx`. It changes no bytes, only ordering: the mono face stops competing with the JS bundle for a preload slot on a cold load. Carried risk written down: the dashboard's queue counts are mono at `text-4xl` and are plausibly the LCP element, so the swap is visible. Shipped because those counts do not exist until their query lands ~700 ms in. One argument to put back if an LCP number ever says otherwise. Spec: unchanged.
- **Y.5 React Compiler.** **MEASURED, REJECTED.** Built both ways: **+10 to +16 kB gzip on all 18 routes** and build time 8.6 → 13.9 s. Item Y.3 won 12 kB in total; the compiler gives it back three times over, everywhere. What it buys is fewer re-renders during interaction, an INP number, and this app's measured bottleneck is the wait for Neon. `babel-plugin-react-compiler` was installed to run the test and removed; `package.json` and the lockfile are unchanged. This settles the plan's open decision #3.
- **Y.6 zod.** **STILL AN INVESTIGATION.** Unchanged from ADR 86: 292 kB on every route, traced to `better-auth`, which loads everywhere for the session. Not a matops import to delete. Do not guess at it.
- **Y.7 The dialogs were not opened.** **NOT VERIFIED.** Browser automation failed again, so the chunks are proven to leave the first load and not proven to arrive on click. Both are a plain `import()` of a module in the same app.

**Series verify:** `pnpm -F @matops/nextjs typecheck` and lint clean · `next build` green in 8.4 s · `/members`, `/coaches` and `/schedule` all 200 against the live Neon database with no runtime error in the HTML. Bundle numbers from `.next/diagnostics/route-bundle-stats.json`, gzipping each listed chunk.

### v4.5 — Streaming, panel by panel (ADR 89)

**Exit test:** the server sends the page shell before the data it prefetched, so the browser downloads and parses the bundle while Neon is still answering. **No migration, no procedure, no screen changed.**

- **X.1 `prefetch()` returns `void`.** **DONE.** ADR 81 had changed it to return the promise so the layout could await it; that made `await Promise.all([prefetch(...)])` the natural call site, and wave 3 wrote it twelve times. Returning `void` (the shape tRPC ships) puts the rule in the type: a call site cannot await it by accident, and `no-floating-promises` has nothing to flag. Spec: unchanged.
- **X.2 Twelve pages stop blocking.** **DONE.** Each page still awaits `currentAcademy()` to branch on role, then fires its prefetches and returns. The queries dehydrate while pending (`shouldDehydrateQuery` has always allowed it), React streams the promises, and `hydrate` rebuilds each query around the streamed promise instead of fetching. Spec: unchanged.
- **X.3 The layout keeps its await, deliberately.** **DONE.** `app-shell.tsx:205` will not draw the shell until `academy.current` and `academy.memberships` both resolve, because the answer is either the shell or the academy gate (ADR 80). Streaming it too was tried and measured: the whole document becomes the mat loader with no page markup in the HTML. Spec: unchanged.
- **X.4 No `<Suspense>` was added.** **PLANNED, NOT DONE, on purpose.** The screens already branch per panel on `isPending` and render the `skeletons.tsx` fallbacks. A boundary around a `useSuspenseQuery` draws the same skeleton at the same moment after splitting a 700-line client component into seven. It becomes load bearing in v4.6, where `cacheComponents` will not build without it, so it is paid for there. Spec: unchanged.
- **X.5 The streaming gate.** **PASSED, measured on the server.** Dashboard page-header markup leaves the server at **125-135 ms** instead of **630-741 ms**, three runs each, chunks timed off the socket. Response size 202.0 → 201.1 kB, so the earlier shell costs nothing. All ten other routes flush their shell at 129-221 ms and finish 200-570 ms later.
- **X.6 A slow-failing prefetch now surfaces.** **NOTED.** ADR 88 relied on `prefetchQuery` swallowing errors. A query that fails fast is still not dehydrated at all, so it degrades to a client fetch as before. One that fails **slowly** is dehydrated pending and its rejection reaches the client, so the panel shows its `ErrorState` with a retry. The per-page role branches mean this should not fire.
- **X.7 The browser gate, still.** **NOT MEASURED.** Same as v4.4's W.7, and now worth more: queries hydrate from a pending promise, which is a different path in `hydrate` than resolved data. Reading it, `initialPromise` is reused and no request is issued. Browser automation failed again (`Tab not found` on every attempt), so the Slow 3G run and the request count are both still inference.

**Series verify:** typecheck 17/17 · `@matops/nextjs` lint clean · `next build` green (18 routes, all `ƒ` except the four already static). Measured against the live Neon database through the dev server on :3004, signed in as the owner of the Alma beta academy. Bundle sizes unchanged, which is expected: no client code was touched. ADR 85 now carries a per-route gzip column for v4.5 and a note saying why its runtime table still has none. The workspace-root `pnpm lint` failure noted under v4.3 is still present and still pre-existing.

### v4.4 — Every route prefetches on the server (ADR 88)

**Exit test:** all twelve pages under `(app)/` prefetch their screen's queries on the server and hydrate them, no query input is built from a local clock, and the three screens that render their window filter it back to local days. **No migration, no procedure, no screen changed.**

- **W.1 The clock contract.** **DONE.** `packages/domain/src/query-window.ts`: query windows snap to **UTC day** boundaries, display boundaries stay local. A window is a cache key, and UTC is the only day boundary a server and a browser in any zone agree on without a round trip. It is also a superset filter, so `groupByDay` / `dayKey` / `sameDay` still decide what a person sees. Passing the academy `timeZone` was rejected: it would serialise `academy.current` ahead of every prefetch. Spec: unchanged.
- **W.2 Four named windows.** **DONE.** `dashboardWeekWindow`, `attendanceWindow`, `studentWeekWindow`, `scheduleWeekWindow(now, offsetWeeks)` (UTC-Monday aligned), all padded a day each side. Spec: unchanged.
- **W.3 Three display filters.** **DONE, and load bearing.** The dashboard already re-filtered everything it drew. `student-screen.tsx` rendered `groupByDay(week.data)` raw and now trims to today plus seven local days; `schedule.tsx` fed `week.data` to both `byDay` and `WeekGrid` and now feeds filtered `rows`; `attendance.tsx` trims its picker to the real `ATTENDANCE_BACKFILL_DAYS`. Deleting any one shows wrong days with nothing failing. Spec: unchanged.
- **W.4 Twelve pages.** **DONE.** Each resolves `academy.current` via the new `currentAcademy()` helper on the request-cached QueryClient (free, the layout already fetched it), branches on role so a student opening `/` does not fire seven staff queries, then `Promise.all`s its prefetches inside `HydrateClient`. Spec: unchanged.
- **W.5 The clock gate.** **PASSED.** Each dehydrated window key in the HTML matches the same window computed independently outside the app: `/` `2026-08-15 → 2026-09-01`, `/schedule` `2026-08-23 → 2026-09-01`, `/attendance` `2026-08-09 → 2026-08-26`. The doubled-request failure mode does not occur.
- **W.6 Payload cost, stated honestly.** **MEASURED.** Dashboard HTML 48.6 → 202.2 kB raw, but **7.0 → 19.1 kB brotli**, which is what Vercel serves. About 12 kB against two round trips ADR 85 timed at 687 ms. Roughly 8 ms on 4G, about break-even on slow 3G.
- **W.7 The browser gate.** **NOT MEASURED.** "Zero tRPC requests after hydration" was never counted, because browser automation was unavailable for the whole slice. Keys match and every entry hydrates fresh under ADR 87, so a refetch would need a mismatch W.5 disproves, but that is inference. ADR 85's runtime table has no v4.4 column yet for the same reason.

**Series verify:** typecheck 17/17 · `@matops/domain`, `@matops/nextjs`, `@matops/expo` lint clean · `next build` green. Every page rendered server-side against the live Neon database and its prefetched procedures read from the dev server's own log. Tests written, not run in-session (standing rule): `packages/domain/test/query-window.test.ts` — run `pnpm -F @matops/domain test`. The workspace-root `pnpm lint` failure noted under v4.3 is still present and still pre-existing.

### v4.3 — One freshness policy (ADR 87)

**Exit test:** how long a cached query stays fresh is decided in one table in `packages/domain`, both clients read it, and no screen sets `staleTime`. **No migration, no procedure, no screen changed.**

- **F.1 The table.** **DONE.** `packages/domain/src/freshness.ts`: exact path, then namespace, then default. Reference data (`academy.*`, `template.*`, `rank.*`, `invite.*`, `payments.plans` / `planOptions` / `getRequisites`) 5 min; `stats.*` 2 min; `notification.unreadCount` and `payments.claims` 1 min; everything else the 30 s default. `staleTimeForQueryKey` returns the default for a non-tRPC key rather than throwing, because a QueryClient default runs for every query in the app. Spec: unchanged.
- **F.2 Both clients read it.** **DONE.** `staleTime: (query) => staleTimeForQueryKey(query.queryKey)` in `apps/nextjs/src/trpc/query-client.ts` and `apps/expo/src/utils/api.tsx`, replacing two separately hardcoded `30_000`s. TanStack v5 accepts a function for `staleTime`, so this is one line per client and no per-query registration. Spec: unchanged.
- **F.3 The call sites lose the decision.** **DONE.** `ACADEMY_STALE_TIME` and the two `staleTime` overrides on `academy.current` / `academy.memberships` are gone from `app-shell.tsx`. Both paths now get their 5 minutes from the table. Spec: unchanged.
- **F.4 The plan's stated reason was wrong.** **NOTED.** The plan justified this wave by "trap 1": a server prefetch is wasted if the client hydrates and finds the entry stale. That does not apply, because the global default was already 30 s rather than 0. This wave is **not** a prerequisite for the prefetch wave. It stands on the two real gains: reference data stops polling for changes it cannot find, and the freshness decision exists in one place instead of being absent in 43.

**Series verify:** typecheck 17/17 · `pnpm -F @matops/domain lint`, `-F @matops/nextjs lint`, `-F @matops/expo lint` all clean. Tests written, not run in-session (standing rule): `packages/domain/test/freshness.test.ts` covers each bucket, path-beats-namespace, the unknown-procedure default and the non-tRPC key fall-through — run `pnpm -F @matops/domain test`. **Note: `pnpm lint` at the workspace root fails on `@matops/nextjs` and `@matops/expo` with "type that could not be resolved" errors in Sentry and expo-camera files. This is pre-existing** (reproduced on a clean tree with the work stashed) **and unrelated to this wave.** Nothing walked through in a browser.

### v4.2 — Frontend performance baseline (ADR 85, 86)

**Exit test:** the two unverified Vercel settings are settled, a route-by-route bundle table and a runtime table exist for every later wave to append to, and the single largest one-line bundle win is taken. **No migration, no procedure, no screen changed.**

- **B.1 Fluid Compute.** **DONE, no change needed.** On, confirmed from the project API (`defaultResourceConfig.fluid: true`) and the Functions settings page. Node 24.x, so optimized concurrency applies. Active CPU billing pauses during the Neon wait, which is where these functions spend their life. Spec: unchanged.
- **B.2 The `fra1` pin.** **DONE, verified live.** ADR 81's P.3 shipped this as inferred. `x-vercel-id: cdg1::fra1::…` through the custom domain (the only host that skips SSO deployment protection) proves edge in Paris, function in Frankfurt. **Carried risk:** the Vercel project _default_ is still `iad1`; only `apps/nextjs/vercel.json` overrides it, so deleting that file moves every function to Virginia with nothing failing. Spec: unchanged.
- **B.3 The baseline tables.** **DONE.** Bundle sizes for all 18 routes and two runtime samples of a dashboard open, in ADR 85. Method correction: Next 16 removed the size columns from `next build`, so First Load JS comes from `.next/diagnostics/route-bundle-stats.json`. Second method correction: the region cannot be read from the `[TRPC]` timing lines, which print a duration only. Spec: unchanged.
- **B.4 LCP is data-bound.** **FINDING.** LCP lands ~50 ms after the last query resolves (740 ms against 687 ms; 996 ms against 953 ms). The page paints when the data arrives, not when the bundle parses. This makes the server-prefetch wave the win and caps what any bundle work can be worth. TTFB is already 34-40 ms because Next streams the RSC shell, so no later wave may gate on it.
- **B.5 The shared bundle is the bundle.** **FINDING.** 1419 kB of the dashboard's 1555 kB first load is 16 chunks shared by all 18 routes; the entire per-route spread is 152 kB. Sentry (536 kB) plus zod (292 kB) is 58% of that floor. This reordered the planned bundle wave, which had been going to start with a canvas poster and a QR component.
- **B.6 Replay leaves the entry bundle.** **DONE.** ADR 86. `Sentry.replayIntegration()` moved out of `integrations[]` into the dynamic-import pattern Sentry documents. Shared floor 1419 → 1316 kB, dashboard 448 → 417 kB gzip, feature kept. Deleting Replay outright wins 20 kB more and was rejected. Found on the way: the `webpack.treeshake` block in `next.config.js` is inert under Turbopack, so the unused tracing code still ships. Spec: unchanged.
- **B.7 Batched procedures run concurrently.** **FINDING.** Five procedures in one tRPC batch complete in 238 ms; five serial 179 ms transaction setups would be 895 ms. So ADR 81's P.7 costs pool connections, not wall clock, and the headline number behind it does not hold. It stays parked, now for a measured reason.
- **B.8 zod.** **NOT DONE, deliberately.** 292 kB on every route, traced by `pnpm why zod` to `better-auth`, which depends on it and loads everywhere for the session. Only five client components import zod or `@matops/validators` themselves. Not a matops import to delete; needs its own investigation.

**Series verify:** typecheck 17/17 · touched packages lint clean · `next build` green (10.5s). Measured in production against the Alma beta demo academy from Lisbon on a warm cache; two samples, which is enough to rank the waves and not enough to defend a 10 ms delta. No throttled or cold-cache run. The `[TRPC]` per-procedure server timings are still uncaptured; they need a live Vercel log tail.

### v4.1 — Archive and permanent erase (ADR 84)

**Exit test:** archiving a member cancels their upcoming bookings and only those, gives the seats back to the class, stops their dues reminders, and leaves every record intact under a new **Archived** tab that restores them in one click; deleting permanently, behind the row's `⋯` menu and a type-the-name dialog, leaves no row about that person anywhere in the gym, and takes their sign-in with it only when this was their last academy. Every action on a member row now lives in that one `⋯` menu. Migration `0026` is a no-op that only makes two existing grants explicit. No screen outside O4 changes.

- **A.1 The gym stops billing people who left.** **DONE.** `claimDueDuesReminders` joined `member` but never filtered its status, so a removed student's `member_dues` row was claimed by the daily cron every month, forever. The status filter goes in the **claim**, not the resolve, so a non-active row is never stamped and a restored member is not silently skipped for that month. `opts.exec` is now injectable (ADR 60's rule, which this helper had escaped), which is what made `packages/db/test/dues-reminder.test.ts` possible at all. Spec: unchanged.
- **A.2 `archived` joins the lifecycle without a migration.** **DONE.** `member.status` is plain `text`, and `canEnroll` is a whitelist, so the new value costs nothing and is denied access by default. `removed` narrows to mean only "declined applicant". `isArchived` and `isOnRoster` in `@matops/domain/access` replace the three separate `!== "removed"` filters in the member list, the growth counts and the referrals screen. Spec: O4, §4.
- **A.3 Archive gives the seats back.** **DONE.** `membership.remove` becomes `membership.archive`. It reuses `setStatusOrRejectLastOwner` for the locked never-ownerless check, then `releaseUpcomingSeats` cancels the member's `booked` rows on **future scheduled** classes only and decrements `booking_count` for the confirmed ones. Past rows are untouched: a past participation row carries the attendance on the same row as the booking. Returns `seatsFreed` so the toast can say what happened. Spec: O4, §4.
- **A.4 Restore covers both dead ends.** **DONE.** `membership.restore` accepts `archived` as well as `suspended`, one path for both, since both promise the row was never thrown away. Cancelled seats do not come back. `membership.archived` is the new owner-only roster behind the tab. Spec: O4.
- **A.5 Permanent erase.** **DONE.** `packages/db/src/erase.ts`: `eraseMemberData` deletes the nine tables that hold a row about the person, in `clearAcademy`'s order, because **no domain table has a foreign key to `member`/`user`** and nothing cascades. It clears referral credit the member held over others and writes a `cleared` audit row, then recomputes `booking_count`. `recomputeBookingCounts` moved out of `seed/augment.ts` into the same module, so no production path imports from `seed/`. `membership.purge` archives first (the ownerless guard, and the recoverable state, since the tenant transaction and the base connection cannot commit as one), erases, drops the `member` row, and drops the `user` row **only when no other membership survives**. An owner cannot erase themselves. Migration `0026` makes the DELETE grant explicit on `member_referral_audit` and `notification` and is a **no-op**: both read as append-only in their own migrations, but `0001`'s `ALTER DEFAULT PRIVILEGES` had already granted all four privileges to `matops_app`, so append-only there was a comment, not a permission. Spec: O4, §4.
- **A.6 Two weights on the screen.** **DONE.** O4 grows a fourth **Archived** tab (owner-only, last, `?tab=archived`). **Archive** replaces the Remove button with copy that says what survives; **Delete permanently** lives only in the row's `⋯` menu (`DropdownMenu`, the `staff.tsx` pattern; `MoreIcon` moved to `primitives.tsx` so both screens share it) behind a dialog that names every record destroyed and unlocks on typing the member's name. `ConfirmDialog` gains `confirmPhrase` plus a controlled `open`, both optional, so the type-to-confirm gate is reusable rather than a one-off. Spec: O4.

**Series verify:** typecheck 17/17 · lint 15/15. Tests written, not run in-session (standing rule): `packages/api/test/membership-lifecycle.test.ts` (archive cancels only future seats and gives the count back, past rows survive, access revoked, roster vs archived tab, never-ownerless, restore keeps rank and notes, cancelled seats stay cancelled, purge leaves nothing in nine tables, referral credit cleared, account deleted only on the last membership, the other academy untouched, no self-erase, tier guards), `packages/db/test/dues-reminder.test.ts`, `packages/db/test/erase-grants.test.ts`, and the new `isArchived` / `isOnRoster` cases in `packages/domain/test/access.test.ts`. **Migration `0026` is applied to Neon** (2026-08-23, 27 rows in `drizzle.__drizzle_migrations`; both DELETE grants verified live, though they were already present). Nothing walked through in a browser.

### v4.0 — API latency (ADR 81)

**Exit test:** a cold dashboard open in dev no longer spends 100-500 ms of sleep per query, an authed procedure issues no session query, `withTenant` opens with one statement instead of two, and the shell's two academy queries arrive with the HTML rather than after hydration. **No migration, no procedure, no screen changed.**

- **P.1 The dev sleep goes.** **DONE.** `packages/api/src/trpc.ts` slept a random 100-500 ms per procedure whenever `NODE_ENV !== "production"` — inherited create-t3-turbo boilerplate meant to expose waterfalls, paid ten times on a ten-query page. The `[TRPC] <path> took <n>ms` log stays, because it is how the next person measures this. Spec: unchanged.
- **P.2 The session comes from its cookie.** **DONE.** `session: { cookieCache: { enabled: true, maxAge: 5 * 60 } }` in `packages/auth/src/index.ts` — 90 ms and two rows off every authed call. **The price: a revoked session stays valid for up to five minutes.** Role and status changes are unaffected (the tenant tier reads `member` live), and so is academy switching (Better Auth refreshes the cookie on `set-active`; `nextCookies()` copies it onto the tRPC response). Spec: unchanged.
- **P.3 Functions run beside the database.** **DONE.** `apps/nextjs/vercel.json` held only a `$schema` key, so every function defaulted to `iad1` while Neon sits in `eu-central-1`. Now `"regions": ["fra1"]`. **Inferred from the config, not measured** — confirm on the next deploy from the `[TRPC]` lines, and that the plan allows region pinning. Spec: unchanged.
- **P.4 One statement opens the tenant transaction.** **DONE.** `SET LOCAL ROLE x` is defined as `SET LOCAL role = x`, so the role is a plain GUC and rides in the same `set_config` call as the academy id. One round trip instead of two, and no interpolated identifier left in the seam. `packages/db/test/tenant.test.ts` is new and is the first test to run the real `withTenant` rather than copy it. Spec: unchanged.
- **P.5 The shell's queries start on the server.** **DONE.** `prefetch()` was defined in `apps/nextjs/src/trpc/server.tsx` and called nowhere, so every byte was fetched after hydration. `(app)/layout.tsx` prefetches `academy.current` + `academy.memberships` and wraps the shell in `HydrateClient`; they dehydrate while pending, so nothing blocks the HTML and `AppShell` is untouched. Spec: unchanged.
- **P.6 Pool and stale time.** **DONE.** `max: 20`, `keepAlive`, `idleTimeoutMillis: 60_000` in `packages/db/src/client.ts` — ten concurrent tenant transactions sat exactly on the `pg` default. **Each Vercel instance holds its own pool**, so watch this against Neon's pooled limit on a scale-out. The two academy queries get a 5-minute stale time at their call site against the global 30 s. Spec: unchanged.
- **P.7 One transaction per HTTP batch.** **NOT DONE, deliberately.** Ten procedures in one batch open ten transactions and pay the 179 ms setup ten times. The largest win left, and a real change to the tenant seam (ADR 12) and the `baseDb` injection point (ADR 60), so it wants its own note rather than a quiet edit.

**Series verify:** hand over `pnpm lint`, `pnpm typecheck`, `pnpm test`. Not run in-session (standing rule). The region pin is unverifiable until the next deploy.

### v3.10 — The membership gate (ADR 82) (replaced by shared memberships, ADR 135)

**Exit test:** with the switch **off**, nothing anywhere changes. With it on: a student with no plan books through the grace window under a countdown strip, then cannot book until they choose a plan; an overdue member books through the same window, then cannot book until they tap **I paid** (which unblocks instantly; an owner reject re-locks); a pending member, staff, cancel, and the QR check-in are never gated; approving a student in a one-plan academy assigns the plan with dues on the 1st of next month, zero extra steps.

- **G.1 The clock.** **DONE.** `bookingAccess` in `@matops/domain/payments`: `ok` / `no_plan` / `grace` / `locked` + `daysUntilLock`, day-granular like `paymentStatus`. No plan anchors on the later of joining and `enforced_at`, so flipping the switch grants the window instead of locking instantly. An open claim short-circuits to `ok`. `bookingAccessMessage` is the one wording both clients render; `firstDueAt` is the 1st of next month, so `rollNextDue` keeps every later due date on the 1st with no new roll logic. Spec: §4.
- **G.2 The columns.** **DONE.** `payment_settings.grace_days` (default 7) + `enforced_at` (null = off), migration `0025`, RLS already on the table. `getMembership` now returns `memberId` + `joinedAt`, so the gate reads the caller's dues without a second member lookup.
- **G.3 The seam.** **DONE.** `payments-gate.ts` (`loadGateSettings` / `loadBookingAccess`, students only); `booking.book` refuses a locked confirmed-tier booking with the strip's own message; `payments.planOptions` + `choosePlan` (one-shot, owner changes it after) + `updateBookingGate` (owner); `membership.approve` auto-assigns a sole active plan. Spec: S9, O7, §4.
- **G.4 The owner sees it.** **DONE.** The **Booking rule** card on O6 Settings (switch + grace days, save on change); `membership.members` returns per-student `access` and the O4 row shows a "booking locked" tag beside the dues dot.
- **G.5 The web student.** **DONE.** The shell strip carries the gate message (error tone once locked, warning during the countdown, the plain overdue copy when the gate is off); `/payments` offers **Choose your membership** when no plan is set; `useBooking` exposes `lockedMessage` and the Book buttons on the week, class detail disable while locked.
- **G.6 The phone.** **DONE.** `OverdueBanner` renders the same three messages; the S9 dues card becomes the plan picker while no plan is set; `useBookClass` short-circuits a locked tap with the same message (inline on detail, toast on the row pill). Cancel and check-in untouched.

**Series verify:** typecheck 17/17 · lint 15/15. Tests written, not run in-session (per the working rule): the clock's boundary cases in `packages/domain/test/payments.test.ts` and the end-to-end gate suite in `packages/api/test/booking-gate.test.ts` (off-switch regression, grace, lock, claim unblock + reject re-lock, pending/staff exemptions, choosePlan first-due + one-shot, approval auto-assign both ways, roster tag, toggle round-trip). **Migration `0025` is applied to Neon** (2026-08-23). The strip, the picker, and the disabled CTAs have not been walked through in a browser or on a device.

### v3.9 — Loading states (ADR 80)

**Exit test:** clicking Members draws the Members screen's own shape before its data arrives, and that shape does not move when the data lands; a cold open weaves the mark rather than drawing grey bars; a wait under 180ms shows nothing at all; reduced motion leaves everything still. **Web only: no migration, no procedure, no screen redesigned.**

- **L.1 The loader.** **DONE.** `_components/mat-loader.tsx` splits the `@matops/ui/logo` seam path into its six planks and draws each on with `stroke-dashoffset`, staggered 90ms in weave order: the two long centre seams, then the four short ones. Same tile, same violet, same 85% seam opacity, so nothing new enters the identity. The keyframes sit in `app/styles.css` beside the blueprint motifs, since NativeWind never has to parse them. `animation-fill-mode: backwards` on a 180ms delay means a boot that resolves faster shows nothing, because a loader that flashes for one frame is worse than no loader. The label is a prop and says what is happening (`Opening your academy`), not `Loading…`. Reduced motion stops the weave and leaves the mark whole. Spec: §3 states.
- **L.2 One skeleton vocabulary, cut from the real shapes.** **DONE.** `_components/skeletons.tsx` builds each piece out of the component it replaces: `SkeletonRow` uses `cardClass()`, `SkeletonSection` draws `Section`'s real hairlines around a placeholder label, `SkeletonQueue` is the O1 tile geometry, `SkeletonWeekGrid` is the O2 column template and its 64px hour rows, `SkeletonCoachCards` is the five-number grid. Structural lines are drawn for real and do not pulse: they are not the unknown part. All 32 `SkeletonRows` call sites moved to a shape that matches what follows, and the two hand-rolled pulses in `dashboard-screen.tsx` became `SkeletonQueue` and `Bar`. `states.tsx` is the empty / failed / no-access half now. Spec: §3 states.
- **L.3 A route change draws the screen, not a hole.** **DONE.** No route under `(app)/` had a `loading.tsx`, so a click held the old screen and swapped the page whole. Twelve routes have one, and each renders the same component the screen's own `isPending` branch renders, so the placeholder appears once and is replaced once. `/` and `/payments` stay deliberately vague: the first is the dashboard or the student week, the second is claims or dues, and `loading.tsx` runs before the shell mounts and knows no role, so both draw only what the two versions share rather than tabs a student never gets. Spec: §3 states.
- **L.4 The boot is not a skeleton.** **DONE.** `AppShell` resolves the academy before it renders anything and the answer is either the shell or the academy gate, which share no chrome, so the old five-bar skeleton was a guess that was wrong for every new member. Both draw the loader. Spec: §3 states.

- **L.5 The phone gate.** **DONE.** `components/mat-loader.tsx` is the same mark and the same 1900ms weave, drawn the way the phone already draws the mark: positioned Views, no SVG dependency (ADR 44). Each seam scales from the end it starts at (`transformOrigin` + `scaleX` / `scaleY`) on the native driver, 90ms apart, behind the same 180ms anti-flash delay. `Loading` in `ui.tsx` now renders it, so all six gates that already called it took it with no call-site change; the three with something nameable to say pass a `label` (`Opening your academy`, `Signing you in`, `Opening your invite`). Spec: §3 states.
- **L.6 The phone skeletons.** **DONE.** `components/skeletons.tsx` mirrors the web file, cut from the real native shapes: the class row keeps the discipline rail, the 48px time column and the row button; the day rule keeps its real hairlines; the stats card is a 22px numeral over its eyebrow. Eight screens moved off the spinner — the week, my classes, the notification feed, class detail, dues, rank, the training card and the walk-in check-in list. One `Animated` pulse for the app, ref-counted so nothing loops while nothing is on screen, and one shared `reduce motion` subscription rather than one per bar. Spec: S4, S5, S6, S7, S9, S13.
- **L.7 One spinner job left.** **DONE.** After the pass `InlineLoading`'s only caller was the onboarding gym search, where the **Find gym** button already spins for that same fetch. The duplicate went and the export with it. A spinner still belongs on an action in flight — `Button` owns that. Spec: unchanged.

**Series verify:** typecheck 17/17 · lint 15/15 · `next build` green, all twelve routes in the list, the keyframes and both classes present in the emitted CSS with the reduced-motion utility winning the cascade. No test change: the whole wave is presentation. **Neither client has been seen running** — no browser extension and no simulator in the build env, so the weave timing, the native `transformOrigin` scaling, and each skeleton's fit to the screen behind it want an eyeball pass (`docs/mobile-device-test.md`).

### v3.5 — A daily cron, off the host (ADR 75) (removed, ADR 135)

**Exit test:** a member who is three days from their due date gets one push + email at 09:00 Lisbon without anyone at the gym doing anything, and gets exactly one that period. No class reminder is sent by the server. **No migration, no domain change, no screen.**

- **C.1 One scheduled job.** **DONE.** `.github/workflows/cron.yml` curls `/api/cron/remind` once a day at **09:00 in Lisbon**, the pilot's zone, with the existing `CRON_SECRET` bearer token. GitHub cron is UTC-only and Portugal moves between UTC+0 and UTC+1, so both hours are scheduled and one guard line keeps whichever tick is 09:00 local; a skipped tick exits 0, so a red run always means the sweep failed. `/api/cron/materialize` is **not** scheduled (ADR 79): the class horizon is the owner's **Rebuild schedule** button, six months at a time. The schedule read no longer materializes. `CRON_SECRET` is the only repo secret; the production URL sits in the workflow, since a domain is public. `curl -fsS` fails the workflow on a bad sweep, which is free monitoring. The scheduler is **not the host**, so Vercel Cron stays removed (ADR 46) and nothing is host-locked. **Daily is a Neon constraint:** Neon Free sleeps after 5 min idle on ~100 compute-hours/month, so each ping buys ≥5 min of compute and a 15-min cadence would keep the database awake (~730 h/month) until it hard-suspends.
- **C.2 Dues only.** **DONE.** The route passes `runReminderSweep({ leadMinutes: 0 })`, which empties the class claim window (`startsAt > now AND startsAt <= now`), so **no class is claimed and none is stamped** — switching it on later loses nothing. The dues half runs for real: one message per member per billing period, due-soon (3 days) or overdue, never a second time in the same period. Class reminders stay on the device (ADR 54): their benefit is fewer no-shows, which v1 does not track, and a daily tick would reach only the classes inside the 2h lead window. Spec: §4, O7 R.1.

**Series verify:** typecheck 17/17 · lint 15/15. No test change — the sweeps' own tests are unchanged and pass `leadMinutes` explicitly.

### v3.7 — The notification center (ADR 77)

**Exit test:** a student whose class is cancelled finds the notice on `/notifications` with push turned off; an owner posts "No class Friday" to students, the button says how many that is, and every one of them has it within a poll; the owner sees their own copy. **Migration `0023`; no scheduler change.** T.6 brings the phone in: same feed, reached from a header bell instead of a tab.

- **T.1 The table.** **DONE.** `notification` (one row per recipient per event: `kind`, `title`, `body`, `link`, `sent_by`, `read_at`), academy-scoped with the standard isolation policy (`DELETE` comes from `0001`'s default privileges; no procedure deletes a row). `insertNotifications` runs on the base connection, because its callers do. `announcementRecipients` + `NOTIFICATION_KIND_LABEL` + `buildAnnouncementMessage` in `@matops/domain`. Spec: S13, O12.
- **T.2 Every event lands in the inbox.** **DONE.** `deliver()` writes the row in its own `try` **before** it pushes, so a dead token cannot cost the member the message; all five existing kinds gained an entry with no new call sites. `DueDuesReminder` grew an `academyId` so the daily dues sweep can address the row. Router: `list` (50, no cursor), `unreadCount`, `markAllRead`, each narrowed to the caller's own user id on top of the academy policy. Spec: §4.
- **T.3 The center on web.** **DONE.** `(app)/notifications` groups the feed by local day with the shared `groupByDay`, dots the unread rows, marks the feed read once per visit (dots kept for that render), and opens `link` on tap. Nav item with the unread badge, using the badge pattern the Members and Payments items already had. Open to every active member — no `routes.ts` entry. Spec: S13.
- **T.4 Announcements.** **DONE.** `announce` on `staffProcedure` behind `AnnounceSchema` (sanitized, title ≤ 80, body ≤ 1000), fanned out through the pure audience rule to active members only. Owners and instructors can both post; the sender's display name is copied onto every row it writes (`sent_by`, migration `0024`) and shown on the feed. The compose box sits above the feed and its button names the reach (`Post to 34`) from `audienceCounts`, the same function that picks the recipients. The sender's own copy is included. Spec: O12.
- **T.5 One delivery choice.** **DROPPED (v3.8).** matops has no mail layouts, so no gym message is emailed at all: the feed plus push is the whole delivery, and a preference with nothing to switch went with it. `notification_pref`, the `/profile` switch, and the "Also send as email" tick are gone. Email carries the sign-in magic link only. Spec: S13, O12, §4.

- **T.6 The feed on the phone.** **DONE.** `apps/expo/src/app/notifications.tsx` is the web screen minus the compose box: the same `groupByDay` day rules, unread dots and mark-read-once effect. It is a pushed screen, not a fifth tab, reached from a **bell in the Schedule and My classes headers** that carries a red dot while anything is unread (`components/notification-bell.tsx`). The bell hides until the membership is active, because the feed is `memberProcedure`. Only a `/class/<id>` row is tappable: `/payments` has no mobile route. The web's mobile top bar gets the same bell and drops Notifications from its bottom tabs; the desktop sidebar keeps the item. Spec: S13.

- **T.7 The phone header.** **DONE.** `components/app-header.tsx` gives every tab screen the same bar the web mobile shell has: mark, academy name, then the bell (and the settings control on Profile). `Screen` gained a `header` slot so the bar sits outside the screen padding, full-bleed on `--card` with a hairline; the screen title moved below it into the content, matching the web's `PageHeader`. The bell and settings emoji are gone: `components/icons.tsx` redraws the web shell's own glyphs with positioned Views at the same stroke weight, the way the tab icons are drawn. Spec: S7, S13.

**Series verify:** typecheck 17/17 · lint 15/15 · `next build` green (`/notifications` in the route list). Tests written, not run in-session (per the working rule): the `notification-rls` leak suite in `packages/db/test`, the router suite in `packages/api/test/notification.test.ts` (feed scoping, unread counts, mark-read isolation, owner-only announce, audience counts, sanitization, the preference round trip) and the audience + message cases in `packages/domain/test/notify.test.ts`. **Migration `0023` is applied to Neon** (checked 2026-08-22: 24 migration rows, RLS on both tables, both policies live).

## Parked — next iteration (do NOT build in v1)

Promote to a slice only on purpose (an ADR or a new roadmap row).

- **Capacity hygiene:** hard caps, booking priority, waitlists, no-show tracking, cancel cut-offs. (tickets 22, 13)
- **Home widget:** ~~parked~~ **promoted to v1.3 R.2** (S10) — still a native fast-follow, off the launch critical path. (ticket 27, ADR 40 plan)
- **Live UI:** SSE + Postgres LISTEN/NOTIFY via a separate always-on worker. (tickets 04, 15, 17)
- **Gym-owned Stripe payments:** [steps A, B and C](stripe-one-time-payments.md). The gym's own Stripe account takes the money; MatOps holds no money and no gym key, and the ADR 40 rules do not change. Slice 0, the owner payment switch (ADR 154), is built. Step A, a Stripe Payment Link on each plan price with Pay by card for students and manual confirmation (ADR 156), is built. Step B1, a webhook from the gym's own Stripe account that confirms paid months automatically (ADR 157), is built; B2 (subscriptions) and B3 (delayed methods) come later. Step C, Connect OAuth (ADR 155), is built on branch `stripe-connect-oauth` and waits for a MatOps Stripe platform account in a supported country. The [full design](stripe-gym-payments-design.md), modelled on MAAT, is the reference for later work. The old `stripe` branch is not a base.
- **Deferred domains:** ~~belts/rank~~ (**promoted to v1.4** — ADR 41; only owner-defined **custom rank ladders** + **bulk** promotion stay parked), ~~announcements~~ (**promoted to v3.7** — ADR 77; **DMs, replies and per-kind preferences** stay parked), ~~curriculum~~ (**promoted to v5.2** — ADR 104, reshaped in v5.3 — ADR 105; the **block library** and the **week-grid timeline** with drag, resize and reorder are built, while the **taught line**, the **coverage report**, the **comment thread** and the **games library** stay parked), cross-academy franchise views, i18n, super-admin. (map "out of scope")

Each is additive by design (new schema file + router + pure logic; the tenant seam is untouched) — architecture.md §8.
