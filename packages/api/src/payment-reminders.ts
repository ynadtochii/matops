import { timingSafeEqual } from "node:crypto";

import type { DbExec } from "@matops/db";
import type { PaymentReminderKind } from "@matops/domain";
import { and, eq, inArray, isNotNull, isNull, withScope } from "@matops/db";
import { db as defaultDb } from "@matops/db/client";
import { entity, paymentReminder } from "@matops/db/schema";
import {
  buildPaymentReminderEmail,
  duePaymentReminder,
  isPaymentReminderHour,
  localDateISO,
} from "@matops/domain";
import { renderEmail, sendEmail } from "@matops/notifications";

import { loadMonthBoard } from "./router/access-plan/months";

/**
 * Default per-run cap on reminder emails so a single sweep stays well inside
 * serverless timeouts and leaves room in Resend's 100/day free quota for
 * magic-link sign-ins and class notices.
 */
export const DEFAULT_PAYMENT_REMINDER_CAP = 50;

export interface RunPaymentRemindersOptions {
  exec?: DbExec;
  now?: Date;
  ignoreHour?: boolean;
  maxEmails?: number;
  appUrl?: string;
  send?: typeof sendEmail;
}

export interface PaymentRemindersSummary {
  organizationsChecked: number;
  organizationsInWindow: number;
  sent: number;
  skipped: number;
  failed: number;
  capped: boolean;
}

interface PendingReminder {
  organizationId: string;
  entityId: string;
  academyName: string;
  assignmentId: string;
  periodStart: string;
  kind: PaymentReminderKind;
  targetDate: string;
  planName: string;
  amount: { priceMinor: number; currency: string } | null;
  email: string;
}

function reminderKey(
  assignmentId: string,
  periodStart: string,
  kind: PaymentReminderKind,
): string {
  return `${assignmentId}:${periodStart}:${kind}`;
}

function payUrlFor(
  appUrl: string | undefined,
  entityId: string,
): string | undefined {
  if (!appUrl) return undefined;
  return `${appUrl.replace(/\/+$/, "")}/entities/${entityId}/payments`;
}

/**
 * Sweep every academy with payments enforced and send due payment reminder
 * emails (`expires_soon` 3 days before expiry; `expired` on the day the unpaid
 * deadline ends) during the academy's 09:00–09:59 local hour.
 *
 * Reads and idempotency writes run under `withScope` (RLS). External email
 * sends happen OUTSIDE any DB transaction so pooled connections are never held
 * across network calls.
 */
export async function runPaymentReminders(
  options: RunPaymentRemindersOptions = {},
): Promise<PaymentRemindersSummary> {
  const exec = options.exec ?? defaultDb;
  const now = options.now ?? new Date();
  const ignoreHour = options.ignoreHour ?? false;
  const maxEmails = options.maxEmails ?? DEFAULT_PAYMENT_REMINDER_CAP;
  const send = options.send ?? sendEmail;

  const enforcedEntities = await exec
    .select({
      id: entity.id,
      organizationId: entity.organizationId,
      name: entity.name,
      isDefault: entity.isDefault,
    })
    .from(entity)
    .where(
      and(
        isNull(entity.deletedAt),
        eq(entity.status, "active"),
        isNotNull(entity.membershipEnforcedAt),
      ),
    );

  // Memberships are organization-scoped (ADR 126), so sweep each organization
  // once using its default enforced academy for name and pay link.
  const byOrg = new Map<string, (typeof enforcedEntities)[number]>();
  for (const row of enforcedEntities) {
    const existing = byOrg.get(row.organizationId);
    if (!existing || (!existing.isDefault && row.isDefault)) {
      byOrg.set(row.organizationId, row);
    }
  }

  let organizationsInWindow = 0;
  let sent = 0;
  let skipped = 0;
  let failed = 0;
  let capped = false;

  for (const academy of byOrg.values()) {
    if (sent >= maxEmails) {
      capped = true;
      break;
    }

    const pending = await withScope(
      { organizationId: academy.organizationId, entityId: academy.id },
      async (tx): Promise<{ inWindow: boolean; items: PendingReminder[] }> => {
        const board = await loadMonthBoard(tx, { payOnly: true, now });
        if (!ignoreHour && !isPaymentReminderHour(now, board.timeZone)) {
          return { inWindow: false, items: [] };
        }

        const today = localDateISO(now, board.timeZone);
        const candidates: PendingReminder[] = [];

        for (const row of board.rows) {
          const email = row.email?.trim();
          if (!email) continue;
          const match = duePaymentReminder(
            {
              paid: row.paid,
              claimed: row.claimed,
              paymentRequired: row.paymentRequired,
              validUntil: row.validUntil,
              deadlineOn: row.deadlineOn,
            },
            today,
          );
          if (!match) continue;
          candidates.push({
            organizationId: academy.organizationId,
            entityId: academy.id,
            academyName: academy.name,
            assignmentId: row.assignmentId,
            periodStart: row.month,
            kind: match.kind,
            targetDate: match.targetDate,
            planName: row.planName,
            amount: row.amount,
            email,
          });
        }

        if (candidates.length === 0) {
          return { inWindow: true, items: [] };
        }

        const existing = await tx
          .select({
            assignmentId: paymentReminder.assignmentId,
            periodStart: paymentReminder.periodStart,
            kind: paymentReminder.kind,
          })
          .from(paymentReminder)
          .where(
            inArray(
              paymentReminder.assignmentId,
              candidates.map((c) => c.assignmentId),
            ),
          );

        const alreadySent = new Set(
          existing.map((e) =>
            reminderKey(e.assignmentId, e.periodStart, e.kind),
          ),
        );

        return {
          inWindow: true,
          items: candidates.filter(
            (c) =>
              !alreadySent.has(
                reminderKey(c.assignmentId, c.periodStart, c.kind),
              ),
          ),
        };
      },
      exec,
    );

    if (!pending.inWindow) continue;
    organizationsInWindow += 1;

    for (const item of pending.items) {
      if (sent >= maxEmails) {
        capped = true;
        break;
      }

      const draft = buildPaymentReminderEmail({
        kind: item.kind,
        academyName: item.academyName,
        planName: item.planName,
        targetDate: item.targetDate,
        amount: item.amount,
        payUrl: payUrlFor(options.appUrl, item.entityId),
      });
      const rendered = renderEmail({
        heading: draft.heading,
        paragraphs: draft.paragraphs,
        cta: draft.cta,
        footer: draft.footer,
      });

      const result = await send({
        to: item.email,
        subject: draft.subject,
        html: rendered.html,
        text: rendered.text,
        idempotencyKey: `pay-rem:${item.assignmentId}:${item.periodStart}:${item.kind}`,
      });

      if (result.ok && result.sent) {
        await withScope(
          { organizationId: item.organizationId },
          async (tx) => {
            await tx
              .insert(paymentReminder)
              .values({
                organizationId: item.organizationId,
                assignmentId: item.assignmentId,
                periodStart: item.periodStart,
                kind: item.kind,
              })
              .onConflictDoNothing();
          },
          exec,
        );
        sent += 1;
      } else if (!result.ok) {
        failed += 1;
      } else {
        skipped += 1;
      }
    }
  }

  return {
    organizationsChecked: byOrg.size,
    organizationsInWindow,
    sent,
    skipped,
    failed,
    capped,
  };
}

function bearerMatches(authHeader: string | null, secret: string): boolean {
  if (!authHeader?.startsWith("Bearer ")) return false;
  const token = authHeader.slice("Bearer ".length);
  const a = Buffer.from(token, "utf8");
  const b = Buffer.from(secret, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export interface PaymentRemindersCronOptions extends RunPaymentRemindersOptions {
  secret?: string;
}

/**
 * HTTP handler for `POST /api/cron/payment-reminders`.
 *
 * Fails closed (503) when `CRON_SECRET` is unset, rejects invalid Bearer
 * tokens with 401, and supports `?force=1` to bypass the 09:00 local-hour
 * gate during manual verification.
 */
export async function paymentRemindersCronResponse(
  request: Request,
  options: PaymentRemindersCronOptions = {},
): Promise<Response> {
  if (!options.secret) {
    return Response.json(
      { error: "CRON_SECRET is not configured" },
      { status: 503 },
    );
  }
  if (!bearerMatches(request.headers.get("authorization"), options.secret)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const force = url.searchParams.get("force") === "1";

  const summary = await runPaymentReminders({
    exec: options.exec,
    now: options.now,
    ignoreHour: options.ignoreHour ?? force,
    maxEmails: options.maxEmails,
    appUrl: options.appUrl,
    send: options.send,
  });

  return Response.json(summary, { status: 200 });
}
