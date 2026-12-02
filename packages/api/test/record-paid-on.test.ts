import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import type { Harness } from "./helpers";
import { harness, rejectionCode } from "./helpers";

const ACAD = "acad_paid_on";
const OTHER = "acad_paid_on_other";
const OWNER = "u_paid_on_owner";
const MANAGER = "u_paid_on_manager";
const OTHER_OWNER = "u_paid_on_other_owner";
const LATE = "u_paid_on_late";
const EARLY = "u_paid_on_early";
const MOVER = "u_paid_on_mover";
const FRESH = "u_paid_on_fresh";
const MANAGED = "u_paid_on_managed";
const KEEPER = "u_paid_on_keeper";
const NOV = "2026-11-01";

describe("recording a payment with the day it was paid (ADR 166)", () => {
  let h: Harness;
  let planId: string;
  let late: string;
  let early: string;
  let mover: string;
  let fresh: string;
  let managed: string;
  let keeper: string;

  const owner = () => h.as(OWNER, ACAD);
  const manager = () => h.as(MANAGER, ACAD);
  const anchorOf = async (assignmentId: string) =>
    (
      await h.pg.query<{
        start_month: string;
        starts_on: string;
        period_anchor: string | null;
        period_anchor_from: string | null;
        earlier_anchors: { from: string; anchor: string }[];
      }>(
        `SELECT to_char(start_month, 'YYYY-MM-DD') AS start_month,
                to_char(starts_on, 'YYYY-MM-DD') AS starts_on,
                to_char(period_anchor, 'YYYY-MM-DD') AS period_anchor,
                to_char(period_anchor_from, 'YYYY-MM-DD') AS period_anchor_from,
                earlier_anchors
           FROM access_assignment WHERE id = $1`,
        [assignmentId],
      )
    ).rows[0];
  const months = async (assignmentId: string) =>
    (
      await h.pg.query<{
        month: string;
        status: string;
        cash_paid_on: string | null;
      }>(
        `SELECT to_char(month, 'YYYY-MM-DD') AS month, status,
                to_char(cash_paid_on, 'YYYY-MM-DD') AS cash_paid_on
           FROM membership_month WHERE assignment_id = $1 ORDER BY month`,
        [assignmentId],
      )
    ).rows;

  beforeAll(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-30T12:00:00Z"));
    h = await harness([
      {
        id: ACAD,
        code: "700166",
        members: [
          {
            userId: OWNER,
            role: "owner",
            status: "active",
            name: "Olga Owner",
          },
          { userId: MANAGER, role: "manager", status: "active" },
          { userId: LATE, role: "student", status: "active" },
          { userId: EARLY, role: "student", status: "active" },
          { userId: MOVER, role: "student", status: "active" },
          { userId: FRESH, role: "student", status: "active" },
          { userId: MANAGED, role: "student", status: "active" },
          { userId: KEEPER, role: "student", status: "active" },
        ],
      },
      {
        id: OTHER,
        code: "700167",
        members: [{ userId: OTHER_OWNER, role: "owner", status: "active" }],
      },
    ]);
    await h.pg.query(
      `UPDATE entity SET membership_enforced_at = now() WHERE id = $1`,
      [ACAD],
    );
    await owner().accessPlan.setPolicy({
      graceDays: 7,
      calendarTimeZone: "UTC",
    });
    planId = (
      await owner().accessPlan.create({
        name: "BJJ",
        entityIds: [ACAD],
        priceMinor: 5000,
        currency: "EUR",
      })
    ).id;
    const assign = async (
      userId: string,
      dates: { startMonth: string } | { startsOn: string },
    ) => (await owner().accessPlan.assign({ userId, planId, ...dates })).id;
    late = await assign(LATE, { startMonth: NOV });
    early = await assign(EARLY, { startMonth: NOV });
    mover = await assign(MOVER, { startsOn: "2026-11-15" });
    fresh = await assign(FRESH, { startsOn: "2026-11-25" });
    managed = await assign(MANAGED, { startsOn: "2026-11-15" });
    keeper = await assign(KEEPER, { startsOn: "2026-11-15" });
  });

  afterAll(async () => {
    vi.useRealTimers();
    await h.close();
  });

  it("refuses a manager who sends another paid-on day", async () => {
    expect(
      await rejectionCode(
        manager().accessPlan.recordPurchase({
          assignmentId: late,
          months: 1,
          paidOn: "2026-11-20",
        }),
      ),
    ).toBe("FORBIDDEN");
  });

  it("keeps the payment day when a manager sends today mid-period", async () => {
    const recorded = await manager().accessPlan.recordPurchase({
      assignmentId: managed,
      months: 1,
      paidOn: "2026-11-30",
    });
    expect(recorded.firstMonth).toBe("2026-11-15");
    expect(await anchorOf(managed)).toMatchObject({
      start_month: "2026-11-15",
      period_anchor: null,
      period_anchor_from: null,
    });
    expect(await months(managed)).toEqual([
      { month: "2026-11-15", status: "confirmed", cash_paid_on: "2026-11-30" },
    ]);
  });

  it("keeps a due date on a period that still starts after the move", async () => {
    await owner().accessPlan.setDueDate({
      assignmentId: keeper,
      month: "2026-11-15",
      stopsOn: "2026-12-05",
    });
    await owner().accessPlan.setDueDate({
      assignmentId: keeper,
      month: "2026-12-15",
      stopsOn: "2026-12-24",
    });
    await owner().accessPlan.recordPurchase({
      assignmentId: keeper,
      months: 1,
      paidOn: "2026-11-20",
    });
    const rows = await h.pg.query<{
      month: string;
      status: string;
      stops_on: string | null;
    }>(
      `SELECT to_char(month, 'YYYY-MM-DD') AS month, status,
              to_char(deadline AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS stops_on
         FROM membership_month WHERE assignment_id = $1 ORDER BY month`,
      [keeper],
    );
    expect(rows.rows).toMatchObject([
      { month: "2026-11-15", status: "unpaid", stops_on: "2026-12-05" },
      { month: "2026-11-20", status: "confirmed" },
    ]);
    const audit = await h.pg.query<{ reason: string }>(
      `SELECT reason FROM membership_month_audit
        WHERE assignment_id = $1 AND event = 'payment_date_changed'`,
      [keeper],
    );
    expect(audit.rows).toEqual([
      { reason: "Paid on 2026-11-20. Due date dropped for 2026-12-15" },
    ]);
  });

  it("refuses a day in the future or more than three months back", async () => {
    for (const paidOn of ["2026-12-01", "2026-08-29"]) {
      expect(
        await rejectionCode(
          owner().accessPlan.recordPurchase({
            assignmentId: late,
            months: 1,
            paidOn,
          }),
        ),
      ).toBe("BAD_REQUEST");
    }
  });

  it("moves the payment day to a backdated day inside a free period", async () => {
    const recorded = await owner().accessPlan.recordPurchase({
      assignmentId: late,
      months: 3,
      paidOn: "2026-11-20",
    });
    expect(recorded).toMatchObject({
      firstMonth: "2026-11-20",
      lastMonth: "2027-01-20",
    });
    expect(await anchorOf(late)).toMatchObject({
      period_anchor: "2026-11-20",
      period_anchor_from: NOV,
      earlier_anchors: [],
    });
    expect(await months(late)).toEqual([
      { month: "2026-11-20", status: "confirmed", cash_paid_on: "2026-11-20" },
      { month: "2026-12-20", status: "confirmed", cash_paid_on: "2026-11-20" },
      { month: "2027-01-20", status: "confirmed", cash_paid_on: "2026-11-20" },
    ]);
    const audit = await h.pg.query<{ month: string; reason: string }>(
      `SELECT to_char(month, 'YYYY-MM-DD') AS month, reason FROM membership_month_audit
        WHERE assignment_id = $1 AND event = 'payment_date_changed'`,
      [late],
    );
    expect(audit.rows).toEqual([{ month: NOV, reason: "Paid on 2026-11-20" }]);
  });

  it("shows the paid-on day and the last valid day", async () => {
    const held = (await h.as(LATE, ACAD).accessPlan.mine()).memberships[0];
    expect([held?.paidOn, held?.validUntil]).toEqual([
      "2026-11-20",
      "2027-02-19",
    ]);
    const [staffView] = await owner().accessPlan.forUser({ userId: LATE });
    expect([staffView?.paidOn, staffView?.validUntil]).toEqual([
      "2026-11-20",
      "2027-02-19",
    ]);
    const board = await owner().accessPlan.monthBoard();
    const row = board.rows.find((r) => r.assignmentId === late);
    expect([row?.paidOn, row?.validUntil]).toEqual([
      "2026-11-20",
      "2027-02-19",
    ]);
  });

  it("starts after the paid coverage when paid inside a paid period", async () => {
    await owner().accessPlan.recordPurchase({ assignmentId: early, months: 1 });
    const recorded = await owner().accessPlan.recordPurchase({
      assignmentId: early,
      months: 1,
      paidOn: "2026-11-10",
    });
    expect(recorded.firstMonth).toBe("2026-12-01");
    expect((await anchorOf(early))?.period_anchor).toBeNull();
    expect(await months(early)).toEqual([
      { month: NOV, status: "confirmed", cash_paid_on: "2026-11-30" },
      { month: "2026-12-01", status: "confirmed", cash_paid_on: "2026-11-10" },
    ]);
  });

  it("moves the start when paid before it and nothing is confirmed", async () => {
    const recorded = await owner().accessPlan.recordPurchase({
      assignmentId: fresh,
      months: 1,
      paidOn: "2026-11-22",
    });
    expect(recorded.firstMonth).toBe("2026-11-22");
    expect(await anchorOf(fresh)).toMatchObject({
      start_month: "2026-11-22",
      starts_on: "2026-11-22",
      period_anchor: null,
    });
  });

  it("lists the date history with the person's name, only in its academy", async () => {
    const history = await owner().accessPlan.dateHistory({
      assignmentId: late,
    });
    expect(history).toMatchObject([
      {
        event: "payment_date_changed",
        month: NOV,
        reason: "Paid on 2026-11-20",
        actorName: "Olga Owner",
      },
    ]);
    expect(
      await rejectionCode(
        h.as(OTHER_OWNER, OTHER).accessPlan.dateHistory({ assignmentId: late }),
      ),
    ).toBe("NOT_FOUND");
  });

  it("keeps earlier payment date changes and replaces a correction", async () => {
    await owner().accessPlan.changePaymentDate({
      assignmentId: mover,
      nextPaymentOn: "2026-12-05",
    });
    vi.setSystemTime(new Date("2026-12-08T12:00:00Z"));
    await owner().accessPlan.changePaymentDate({
      assignmentId: mover,
      nextPaymentOn: "2026-12-20",
    });
    vi.setSystemTime(new Date("2026-12-08T12:05:00Z"));
    await owner().accessPlan.changePaymentDate({
      assignmentId: mover,
      nextPaymentOn: "2026-12-22",
    });
    expect(await anchorOf(mover)).toMatchObject({
      period_anchor: "2026-12-22",
      period_anchor_from: "2026-12-05",
      earlier_anchors: [{ from: "2026-11-15", anchor: "2026-12-05" }],
    });
    const held = (await h.as(MOVER, ACAD).accessPlan.mine()).memberships[0];
    expect(held?.periodLabel).toBe("5 Dec to 21 Dec 2026");
    const history = await owner().accessPlan.dateHistory({
      assignmentId: mover,
    });
    expect(history.map((r) => r.reason)).toEqual([
      "Next payment 2026-12-22",
      "Next payment 2026-12-20",
      "Next payment 2026-12-05",
    ]);
    vi.setSystemTime(new Date("2026-11-30T12:00:00Z"));
  });
});
