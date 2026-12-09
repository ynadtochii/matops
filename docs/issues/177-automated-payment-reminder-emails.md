# 177: Automated payment reminder emails

**Status:** accepted, 2026-12-09. Domain, DB, API, route handler and GitHub Actions workflow built. Builds on ADR 34 (notifications layering), ADR 75 (GitHub Actions cron), ADR 126 (org-scoped memberships), ADR 154 (owner payment switch), ADR 163 (rolling periods) and ADR 175 (members keep it until).

## Problem

When an academy turns payments on (`entity.membership_enforced_at IS NOT NULL`), students have no automated email nudge before a paid period ends or before an unpaid payment deadline passes. Staff either chase members by hand or students only find out when booking is blocked.

## Decision

1. **Enforced academies only, during 09:00–09:59 local time.** Only organizations with an active, non-deleted academy whose `membership_enforced_at` is set are swept. Each organization is swept once per day during its academy's `09:00–09:59` local hour (DST-aware via `Intl.DateTimeFormat`).
2. **Two reminder kinds, pure domain rules (`packages/domain/src/payment-reminder.ts`).**
   - `expires_soon`: sent 3 days before a paid period ends (`validUntil`) or 3 days before an unpaid period's deadline (`deadlineOn`).
   - `expired`: sent on the local day an unpaid deadline ends (`deadlineOn === today`).
   - Free plans (`!paymentRequired`), already-claimed current or next periods, archived/suspended/pending members, used-up class packs, and periods past `members_keep_until` are skipped.
3. **Strict idempotency with `payment_reminder`.** Migration `0032_payment_reminders` adds the org-scoped RLS table `payment_reminder` with `UNIQUE(organization_id, assignment_id, period_start, kind, target_date)` and an matching Resend `idempotencyKey`. Including `target_date` ensures an unpaid-deadline `expires_soon` does not suppress a later paid-period `expires_soon` (or a moved due date) in the same period. Wired into member erasure, seed teardown, and self-chosen plan swaps (`studentPlan.choose`).
4. **Three-layer notifications split & safe DB usage.** Pure email copy lives in `packages/domain`, Resend transport in `packages/notifications`, and orchestration in `packages/api/src/payment-reminders.ts`. Reads and deduplication writes run under `withScope` (RLS); outbound Resend calls happen outside any DB transaction, capped at 50 emails per run.
5. **Off-host hourly trigger.** `.github/workflows/payment-reminders.yml` calls `POST /api/cron/payment-reminders` hourly with `Authorization: Bearer $CRON_SECRET` (skipping cleanly when secrets are unset). The route fails closed (`503`) if `CRON_SECRET` is unset and rejects invalid tokens with `401`. No `dynamic` or `runtime` export is set (ADR 91).

## Data

Migration `0032_payment_reminders`, structure only:

- Table `payment_reminder` (`id`, `organization_id`, `assignment_id`, `period_start`, `kind`, `target_date`, `sent_at`), check `kind in ('expires_soon', 'expired')`, same-org FK to `access_assignment`, unique index `payment_reminder_once` on `(organization_id, assignment_id, period_start, kind, target_date)`, RLS on `app.organization_id`, four grants to `matops_app`.
