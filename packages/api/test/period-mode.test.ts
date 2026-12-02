import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import type { Harness } from "./helpers";
import { harness, rejectionCode } from "./helpers";

const ACAD = "acad_period_mode";
const OWNER = "u_period_mode_owner";
const MANAGER = "u_period_mode_manager";
const JOINER = "u_period_mode_joiner";
const PAYER = "u_period_mode_payer";
const NOV = "2026-11-01";

describe("calendar months for the whole academy (ADR 167)", () => {
  let h: Harness;
  let planId: string;

  const owner = () => h.as(OWNER, ACAD);
  const manager = () => h.as(MANAGER, ACAD);
  const assignmentOf = async (assignmentId: string) =>
    (
      await h.pg.query<{
        start_month: string;
        starts_on: string;
        period_anchor: string | null;
      }>(
        `SELECT to_char(start_month, 'YYYY-MM-DD') AS start_month,
                to_char(starts_on, 'YYYY-MM-DD') AS starts_on,
                to_char(period_anchor, 'YYYY-MM-DD') AS period_anchor
           FROM access_assignment WHERE id = $1`,
        [assignmentId],
      )
    ).rows[0];

  beforeAll(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-20T12:00:00Z"));
    h = await harness([
      {
        id: ACAD,
        code: "700168",
        members: [
          { userId: OWNER, role: "owner", status: "active" },
          { userId: MANAGER, role: "manager", status: "active" },
          { userId: JOINER, role: "student", status: "active" },
          { userId: PAYER, role: "student", status: "active" },
        ],
      },
    ]);
    await h.pg.query(
      `UPDATE entity SET membership_enforced_at = now() WHERE id = $1`,
      [ACAD],
    );
    planId = (
      await owner().accessPlan.create({
        name: "BJJ",
        entityIds: [ACAD],
        priceMinor: 5000,
        currency: "EUR",
      })
    ).id;
  });

  afterAll(async () => {
    vi.useRealTimers();
    await h.close();
  });

  it("is rolling before the owner picks", async () => {
    expect((await owner().accessPlan.policy()).periodMode).toBe("rolling");
  });

  it("lets only the owner change it", async () => {
    expect(
      await rejectionCode(
        manager().accessPlan.setPolicy({
          graceDays: 7,
          calendarTimeZone: "UTC",
          periodMode: "monthly",
        }),
      ),
    ).toBe("FORBIDDEN");
    await owner().accessPlan.setPolicy({
      graceDays: 7,
      calendarTimeZone: "UTC",
      periodMode: "monthly",
    });
    expect((await owner().accessPlan.policy()).periodMode).toBe("monthly");
  });

  it("starts a new membership on the 1st and keeps the join day", async () => {
    const { id } = await owner().accessPlan.assign({ userId: JOINER, planId });
    expect(await assignmentOf(id)).toEqual({
      start_month: NOV,
      starts_on: "2026-11-20",
      period_anchor: null,
    });
    const [view] = await owner().accessPlan.forUser({ userId: JOINER });
    expect(view?.periodMode).toBe("monthly");
  });

  it("keeps the payment day when a payment is backdated inside a free period", async () => {
    const { id } = await owner().accessPlan.assign({ userId: PAYER, planId });
    const recorded = await owner().accessPlan.recordPurchase({
      assignmentId: id,
      months: 1,
      paidOn: "2026-11-10",
    });
    expect(recorded.firstMonth).toBe(NOV);
    expect((await assignmentOf(id))?.period_anchor).toBeNull();
    const rows = await h.pg.query<{ month: string; cash_paid_on: string }>(
      `SELECT to_char(month, 'YYYY-MM-DD') AS month,
              to_char(cash_paid_on, 'YYYY-MM-DD') AS cash_paid_on
         FROM membership_month WHERE assignment_id = $1 ORDER BY month`,
      [id],
    );
    expect(rows.rows).toEqual([{ month: NOV, cash_paid_on: "2026-11-10" }]);
  });

  it("refuses a payment date change", async () => {
    const [view] = await owner().accessPlan.forUser({ userId: JOINER });
    expect(
      await rejectionCode(
        owner().accessPlan.changePaymentDate({
          assignmentId: view?.id ?? "",
          nextPaymentOn: "2026-12-05",
        }),
      ),
    ).toBe("CONFLICT");
  });
});
