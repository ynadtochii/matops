import { timingSafeEqual } from "node:crypto";

import type { DbExec } from "@matops/db";
import type { Money, PaymentReminderKind } from "@matops/domain";
import { and, eq, inArray, isNotNull, isNull, or, withScope } from "@matops/db";
import { db as defaultDb } from "@matops/db/client";
import {
  accessAssignment,
  accessPlan,
  entity,
  entityMembership,
  membershipMonth,
  paymentReminder,
  person,
} from "@matops/db/schema";
import {
  addLocalDays,
  buildPaymentReminderEmail,
  duePaymentReminder,
  isPaymentReminderHour,
  localDateISO,
  periodPayable,
} from "@matops/domain";
import { renderEmail, sendEmail } from "@matops/notifications";

import { packClassCounts } from "./class-limit";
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
  /**
   * Optional academy-local hour (0–23) gate. When omitted (default for the
   * once-daily 09:00 UTC Europe sweep), every active enforced academy is swept.
   */
  targetHour?: number;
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
  amount: Money | null;
  email: string;
}

function reminderKey(
  assignmentId: string,
  periodStart: string,
  kind: PaymentReminderKind,
  targetDate: string,
): string {
  return `${assignmentId}:${periodStart}:${kind}:${targetDate}`;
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
  const targetHour = options.targetHour;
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
        if (
          targetHour !== undefined &&
          !isPaymentReminderHour(now, board.timeZone, targetHour)
        ) {
          return { inWindow: false, items: [] };
        }

        const today = localDateISO(now, board.timeZone);
        const matched: {
          reminder: PendingReminder;
          personId: string;
          paid: boolean;
          validUntil: string | null;
        }[] = [];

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
          matched.push({
            personId: row.userId,
            paid: row.paid,
            validUntil: row.validUntil,
            reminder: {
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
            },
          });
        }

        if (matched.length === 0) {
          return { inWindow: true, items: [] };
        }

        const personIds = [...new Set(matched.map((m) => m.personId))];
        const people = await tx
          .select({ id: person.id, accountUserId: person.accountUserId })
          .from(person)
          .where(inArray(person.id, personIds));
        const accountByPerson = new Map(
          people.map((p) => [p.id, p.accountUserId]),
        );
        const accountIds = people
          .map((p) => p.accountUserId)
          .filter((id): id is string => id !== null);

        const activeMemberships = await tx
          .select({
            personId: entityMembership.personId,
            userId: entityMembership.userId,
          })
          .from(entityMembership)
          .where(
            and(
              eq(entityMembership.status, "active"),
              accountIds.length > 0
                ? or(
                    inArray(entityMembership.personId, personIds),
                    and(
                      isNull(entityMembership.personId),
                      inArray(entityMembership.userId, accountIds),
                    ),
                  )
                : inArray(entityMembership.personId, personIds),
            ),
          );
        const activeByPerson = new Set(
          activeMemberships
            .map((m) => m.personId)
            .filter((id): id is string => id !== null),
        );
        const activeByUser = new Set(
          activeMemberships
            .map((m) => m.userId)
            .filter((id): id is string => id !== null),
        );

        const assignmentIds = matched.map((m) => m.reminder.assignmentId);
        const metaRows = await tx
          .select({
            id: accessAssignment.id,
            startsOn: accessAssignment.startsOn,
            endMonth: accessAssignment.endMonth,
            packClasses: accessPlan.packClasses,
            onSaleFrom: accessPlan.onSaleFrom,
            onSaleUntil: accessPlan.onSaleUntil,
            membersKeepUntil: accessPlan.membersKeepUntil,
          })
          .from(accessAssignment)
          .innerJoin(accessPlan, eq(accessPlan.id, accessAssignment.planId))
          .where(inArray(accessAssignment.id, assignmentIds));
        const metaByAssignment = new Map(metaRows.map((r) => [r.id, r]));

        const paidAssignmentIds = matched
          .filter((m) => m.paid)
          .map((m) => m.reminder.assignmentId);
        const reportedRows =
          paidAssignmentIds.length > 0
            ? await tx
                .select({
                  assignmentId: membershipMonth.assignmentId,
                  month: membershipMonth.month,
                })
                .from(membershipMonth)
                .where(
                  and(
                    inArray(membershipMonth.assignmentId, paidAssignmentIds),
                    eq(membershipMonth.status, "reported"),
                  ),
                )
            : [];
        const reportedNext = new Set(
          reportedRows.map((r) => `${r.assignmentId}:${r.month}`),
        );

        const packPersonIds = [
          ...new Set(
            matched
              .filter((m) => {
                const meta = metaByAssignment.get(m.reminder.assignmentId);
                return meta?.packClasses != null && meta.endMonth !== null;
              })
              .map((m) => m.personId),
          ),
        ];
        const packCounts = new Map<string, { used: number; limit: number }>();
        for (const personId of packPersonIds) {
          const counts = await packClassCounts(tx, {
            personId,
            accountUserId: accountByPerson.get(personId) ?? null,
          });
          for (const [id, count] of counts) {
            packCounts.set(id, count);
          }
        }

        const eligible: PendingReminder[] = [];
        for (const m of matched) {
          const accountId = accountByPerson.get(m.personId) ?? null;
          const isActive =
            activeByPerson.has(m.personId) ||
            (accountId !== null && activeByUser.has(accountId));
          if (!isActive) continue;

          const meta = metaByAssignment.get(m.reminder.assignmentId);
          if (!meta) continue;

          const pack = packCounts.get(m.reminder.assignmentId);
          if (pack !== undefined && pack.used >= pack.limit) continue;

          const planDates = {
            onSaleFrom: meta.onSaleFrom,
            onSaleUntil: meta.onSaleUntil,
            membersKeepUntil: meta.membersKeepUntil,
          };
          if (m.paid && m.validUntil !== null) {
            const nextStart = addLocalDays(m.validUntil, 1);
            if (reportedNext.has(`${m.reminder.assignmentId}:${nextStart}`)) {
              continue;
            }
            if (
              meta.packClasses === null &&
              !periodPayable(planDates, {
                startsOn: meta.startsOn,
                periodStart: nextStart,
                today,
              })
            ) {
              continue;
            }
          } else if (
            !periodPayable(planDates, {
              startsOn: meta.startsOn,
              periodStart: m.reminder.periodStart,
              today,
            })
          ) {
            continue;
          }

          eligible.push(m.reminder);
        }

        if (eligible.length === 0) {
          return { inWindow: true, items: [] };
        }

        const existing = await tx
          .select({
            assignmentId: paymentReminder.assignmentId,
            periodStart: paymentReminder.periodStart,
            kind: paymentReminder.kind,
            targetDate: paymentReminder.targetDate,
          })
          .from(paymentReminder)
          .where(
            inArray(
              paymentReminder.assignmentId,
              eligible.map((c) => c.assignmentId),
            ),
          );

        const alreadySent = new Set(
          existing.map((e) =>
            reminderKey(e.assignmentId, e.periodStart, e.kind, e.targetDate),
          ),
        );

        return {
          inWindow: true,
          items: eligible.filter(
            (c) =>
              !alreadySent.has(
                reminderKey(
                  c.assignmentId,
                  c.periodStart,
                  c.kind,
                  c.targetDate,
                ),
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

      const key = reminderKey(
        item.assignmentId,
        item.periodStart,
        item.kind,
        item.targetDate,
      );
      const result = await send({
        to: item.email,
        subject: draft.subject,
        html: rendered.html,
        text: rendered.text,
        idempotencyKey: `pay-rem:${key}`,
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
                targetDate: item.targetDate,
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
 * Fails closed (503) when `CRON_SECRET` is unset and rejects invalid Bearer
 * tokens with 401.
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

  const summary = await runPaymentReminders({
    exec: options.exec,
    now: options.now,
    targetHour: options.targetHour,
    maxEmails: options.maxEmails,
    appUrl: options.appUrl,
    send: options.send,
  });

  return Response.json(summary, { status: 200 });
}
