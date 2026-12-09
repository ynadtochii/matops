import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { eq } from "@matops/db";
import { entity } from "@matops/db/schema";

import type { Harness } from "./helpers";
import {
  paymentRemindersCronResponse,
  runPaymentReminders,
} from "../src/payment-reminders";
import { harness, memberId } from "./helpers";

const ACAD = "acad_pay_rem";
const OWNER = "u_rem_owner";
const PAID_STUDENT = "u_rem_paid";
const UNPAID_STUDENT = "u_rem_unpaid";
const CLAIMED_STUDENT = "u_rem_claimed";

describe("payment reminders sweep", () => {
  let h: Harness;
  let planId: string;
  let paidAssignmentId: string;
  let unpaidAssignmentId: string;
  let claimedAssignmentId: string;

  const owner = () => h.as(OWNER, ACAD);

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-08-01T09:00:00Z"));
    h = await harness([
      {
        id: ACAD,
        code: "701699",
        members: [
          { userId: OWNER, role: "owner", status: "active" },
          { userId: PAID_STUDENT, role: "student", status: "active" },
          { userId: UNPAID_STUDENT, role: "student", status: "active" },
          { userId: CLAIMED_STUDENT, role: "student", status: "active" },
        ],
      },
    ]);
    planId = (
      await owner().accessPlan.create({
        name: "Unlimited",
        entityIds: [ACAD],
        priceMinor: 8000,
        currency: "EUR",
      })
    ).id;
    await owner().accessPlan.setPolicy({
      graceDays: 7,
      calendarTimeZone: "Europe/Kyiv",
    });
    await owner().paymentMethod.save({
      kind: "cash",
      label: "Cash",
      details: "",
      enabled: true,
    });

    paidAssignmentId = (
      await owner().accessPlan.assign({
        userId: PAID_STUDENT,
        planId,
        startMonth: "2026-09-01",
      })
    ).id;
    await owner().accessPlan.markMonth({
      assignmentId: paidAssignmentId,
      month: "2026-09-01",
      paid: true,
    });

    unpaidAssignmentId = (
      await owner().accessPlan.assign({
        userId: UNPAID_STUDENT,
        planId,
        startMonth: "2026-08-01",
      })
    ).id;
    await owner().accessPlan.markMonth({
      assignmentId: unpaidAssignmentId,
      month: "2026-08-01",
      paid: true,
    });

    claimedAssignmentId = (
      await owner().accessPlan.assign({
        userId: CLAIMED_STUDENT,
        planId,
        startMonth: "2026-08-01",
      })
    ).id;
    await owner().accessPlan.markMonth({
      assignmentId: claimedAssignmentId,
      month: "2026-08-01",
      paid: true,
    });
    vi.setSystemTime(new Date("2026-09-01T09:00:00Z"));
    const cashId = (
      await owner().paymentMethod.save({
        kind: "cash",
        label: "Cash",
        details: "",
        enabled: true,
      })
    ).id;
    await h.as(CLAIMED_STUDENT, ACAD).accessPlan.claimMonth({
      assignmentId: claimedAssignmentId,
      methodId: cashId,
      cashPaidTo: OWNER,
      cashPaidOn: "2026-09-01",
    });

    await h.exec
      .update(entity)
      .set({ membershipEnforcedAt: new Date("2026-09-01T00:00:00Z") })
      .where(eq(entity.id, ACAD));
  });

  afterEach(async () => {
    await h.close();
    vi.useRealTimers();
  });

  it("respects an explicit targetHour gate when provided", async () => {
    const sent: unknown[] = [];
    // Europe/Kyiv is UTC+3 in September, so 05:30 UTC is 08:30 local (not hour 9).
    const summary = await runPaymentReminders({
      exec: h.exec,
      now: new Date("2026-09-08T05:30:00Z"),
      targetHour: 9,
      send: (payload) => {
        sent.push(payload);
        return Promise.resolve({ sent: true, ok: true, outcome: "accepted" });
      },
    });
    expect(summary).toEqual({
      organizationsChecked: 1,
      organizationsInWindow: 0,
      sent: 0,
      skipped: 0,
      failed: 0,
      capped: false,
    });
    expect(sent).toHaveLength(0);
  });

  it("sends expires_soon 3 days before unpaid deadline and expired on the day it ends, idempotently", async () => {
    const sent: {
      to: string | string[];
      subject: string;
      idempotencyKey?: string;
    }[] = [];
    const fakeSend = (payload: {
      to: string | string[];
      subject: string;
      idempotencyKey?: string;
    }) => {
      sent.push(payload);
      return Promise.resolve({
        sent: true,
        ok: true,
        outcome: "accepted" as const,
      });
    };

    // graceDays=7 on 2026-09-01 → deadlineOn = 2026-09-08.
    // 3 days before = 2026-09-05 at the daily 09:00 UTC sweep (10:00 Lisbon / 11:00 CET / 12:00 Kyiv in summer).
    const soon = await runPaymentReminders({
      exec: h.exec,
      now: new Date("2026-09-05T09:00:00Z"),
      appUrl: "https://app.matops.test",
      send: fakeSend,
    });
    expect(soon).toMatchObject({
      organizationsChecked: 1,
      organizationsInWindow: 1,
      sent: 1,
      failed: 0,
    });
    expect(sent).toHaveLength(1);
    expect(sent[0]?.to).toBe(`${UNPAID_STUDENT}@test.local`);
    expect(sent[0]?.subject).toContain("expires soon");
    expect(sent[0]?.idempotencyKey).toBe(
      `pay-rem:${unpaidAssignmentId}:2026-09-01:expires_soon:2026-09-08`,
    );

    // Running again in the same window is strictly idempotent.
    const repeat = await runPaymentReminders({
      exec: h.exec,
      now: new Date("2026-09-05T06:45:00Z"),
      send: fakeSend,
    });
    expect(repeat.sent).toBe(0);
    expect(sent).toHaveLength(1);

    // Same day the deadline ends = 2026-09-08 at the daily 09:00 UTC sweep.
    // Claimed student is never emailed.
    const ended = await runPaymentReminders({
      exec: h.exec,
      now: new Date("2026-09-08T09:00:00Z"),
      send: fakeSend,
    });
    expect(ended.sent).toBe(1);
    expect(sent).toHaveLength(2);
    expect(sent[1]?.to).toBe(`${UNPAID_STUDENT}@test.local`);
    expect(sent[1]?.subject).toContain("ends today");
    expect(sent[1]?.idempotencyKey).toBe(
      `pay-rem:${unpaidAssignmentId}:2026-09-01:expired:2026-09-08`,
    );
  });

  it("sends expires_soon 3 days before a paid period ends", async () => {
    const sent: { to: string | string[]; idempotencyKey?: string }[] = [];
    // Paid through 2026-09-30 → 3 days before is 2026-09-27 at 09:05 Europe/Kyiv (06:05 UTC).
    const summary = await runPaymentReminders({
      exec: h.exec,
      now: new Date("2026-09-27T06:05:00Z"),
      send: (payload) => {
        sent.push(payload);
        return Promise.resolve({ sent: true, ok: true, outcome: "accepted" });
      },
    });
    expect(summary.sent).toBe(1);
    expect(sent[0]).toMatchObject({
      to: `${PAID_STUDENT}@test.local`,
      idempotencyKey: `pay-rem:${paidAssignmentId}:2026-09-01:expires_soon:2026-09-30`,
    });
  });

  it("still sends paid expires_soon after an unpaid expires_soon in the same period", async () => {
    const sent: { to: string | string[]; idempotencyKey?: string }[] = [];
    const fakeSend = (payload: {
      to: string | string[];
      idempotencyKey?: string;
    }) => {
      sent.push(payload);
      return Promise.resolve({
        sent: true,
        ok: true,
        outcome: "accepted" as const,
      });
    };

    // 2026-09-05: unpaid expires_soon for 2026-09-08 deadline.
    await runPaymentReminders({
      exec: h.exec,
      now: new Date("2026-09-05T06:15:00Z"),
      send: fakeSend,
    });
    expect(sent).toHaveLength(1);

    // Student pays September; on 2026-09-27 they should get paid expires_soon for 2026-09-30.
    await owner().accessPlan.markMonth({
      assignmentId: unpaidAssignmentId,
      month: "2026-09-01",
      paid: true,
    });
    await runPaymentReminders({
      exec: h.exec,
      now: new Date("2026-09-27T06:05:00Z"),
      send: fakeSend,
    });
    expect(
      sent.some(
        (s) =>
          s.to === `${UNPAID_STUDENT}@test.local` &&
          s.idempotencyKey ===
            `pay-rem:${unpaidAssignmentId}:2026-09-01:expires_soon:2026-09-30`,
      ),
    ).toBe(true);
  });

  it("skips archived members and allows self-chosen plan swap after a reminder", async () => {
    // Archive unpaid student; they should no longer be emailed.
    const roster = await owner().membership.members();
    const unpaidMember = roster.find(
      (m) => m.memberId === memberId(ACAD, UNPAID_STUDENT),
    );
    if (!unpaidMember) throw new Error("expected unpaid member on roster");
    await owner().membership.archive({ memberId: unpaidMember.memberId });

    const sent: { to: string | string[] }[] = [];
    const summary = await runPaymentReminders({
      exec: h.exec,
      now: new Date("2026-09-08T06:10:00Z"),
      send: (payload) => {
        sent.push(payload);
        return Promise.resolve({ sent: true, ok: true, outcome: "accepted" });
      },
    });
    expect(summary.sent).toBe(0);
    expect(sent).toHaveLength(0);

    // A student who chose a plan and received an expired reminder can still swap plans.
    const secondPlanId = (
      await owner().accessPlan.create({
        name: "Twice a week",
        entityIds: [ACAD],
        priceMinor: 6000,
        currency: "EUR",
      })
    ).id;
    const swapper = "u_rem_swapper";
    await h.close();
    h = await harness([
      {
        id: ACAD,
        code: "701699",
        members: [
          { userId: OWNER, role: "owner", status: "active" },
          { userId: swapper, role: "student", status: "active" },
        ],
      },
    ]);
    await h.exec
      .update(entity)
      .set({ membershipEnforcedAt: new Date("2026-09-01T00:00:00Z") })
      .where(eq(entity.id, ACAD));
    await owner().accessPlan.setPolicy({
      graceDays: 7,
      calendarTimeZone: "Europe/Kyiv",
    });
    await owner().paymentMethod.save({
      kind: "cash",
      label: "Cash",
      details: "",
      enabled: true,
    });
    const p1 = (
      await owner().accessPlan.create({
        name: "Plan A",
        entityIds: [ACAD],
        priceMinor: 5000,
        currency: "EUR",
      })
    ).id;
    const p2 = (
      await owner().accessPlan.create({
        name: "Plan B",
        entityIds: [ACAD],
        priceMinor: 6000,
        currency: "EUR",
      })
    ).id;
    expect(secondPlanId).toBeTruthy();

    vi.setSystemTime(new Date("2026-09-01T05:00:00Z"));
    await h.as(swapper, ACAD).studentPlan.choose({ planId: p1 });

    // 09:10 Kyiv same day triggers `expired` reminder for the self-chosen plan.
    const rem = await runPaymentReminders({
      exec: h.exec,
      now: new Date("2026-09-01T06:10:00Z"),
      send: () =>
        Promise.resolve({ sent: true, ok: true, outcome: "accepted" }),
    });
    expect(rem.sent).toBe(1);

    // Swapping plans must not fail with a payment_reminder FK violation.
    await expect(
      h.as(swapper, ACAD).studentPlan.choose({ planId: p2 }),
    ).resolves.toBeDefined();
  });

  it("ignores academies where payments are not enforced", async () => {
    await h.exec
      .update(entity)
      .set({ membershipEnforcedAt: null })
      .where(eq(entity.id, ACAD));

    const summary = await runPaymentReminders({
      exec: h.exec,
      now: new Date("2026-09-08T06:10:00Z"),
      send: () =>
        Promise.resolve({ sent: true, ok: true, outcome: "accepted" }),
    });
    expect(summary.organizationsChecked).toBe(0);
    expect(summary.sent).toBe(0);
  });

  it("protects the HTTP handler with CRON_SECRET", async () => {
    const missing = await paymentRemindersCronResponse(
      new Request("https://app.matops.test/api/cron/payment-reminders", {
        method: "POST",
      }),
      { exec: h.exec },
    );
    expect(missing.status).toBe(503);

    const wrong = await paymentRemindersCronResponse(
      new Request("https://app.matops.test/api/cron/payment-reminders", {
        method: "POST",
        headers: { authorization: "Bearer wrong" },
      }),
      { exec: h.exec, secret: "top-secret" },
    );
    expect(wrong.status).toBe(401);

    const ok = await paymentRemindersCronResponse(
      new Request("https://app.matops.test/api/cron/payment-reminders", {
        method: "POST",
        headers: { authorization: "Bearer top-secret" },
      }),
      {
        exec: h.exec,
        secret: "top-secret",
        now: new Date("2026-09-08T06:10:00Z"),
        send: () =>
          Promise.resolve({ sent: true, ok: true, outcome: "accepted" }),
      },
    );
    expect(ok.status).toBe(200);
    const body = (await ok.json()) as { sent: number };
    expect(body.sent).toBe(1);
  });
});
