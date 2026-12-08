import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import type { Harness } from "./helpers";
import { harness, rejectionCode, uploadProof } from "./helpers";

const ACAD = "acad_min_periods";
const OWNER = "u_min_owner";
const MANAGER = "u_min_manager";
const STUDENT = "u_min_student";
const DESK = "u_min_desk";
const PLAIN = "u_min_plain";
const NOV = "2026-11-01";

describe("minimum periods on a plan", () => {
  let h: Harness;
  let planId: string;
  let plainPlanId: string;
  let bankId: string;
  let studentAssignment: string;
  let deskAssignment: string;
  let plainAssignment: string;

  const owner = () => h.as(OWNER, ACAD);
  const manager = () => h.as(MANAGER, ACAD);
  const student = () => h.as(STUDENT, ACAD);
  const desk = () => h.as(DESK, ACAD);
  const statuses = async (assignmentId: string) =>
    (
      await h.pg.query<{ month: string; status: string }>(
        `SELECT to_char(month, 'YYYY-MM-DD') AS month, status FROM membership_month WHERE assignment_id = $1 ORDER BY month`,
        [assignmentId],
      )
    ).rows;
  const mine = async (who = student()) => {
    const held = (await who.accessPlan.mine()).memberships[0];
    if (!held) throw new Error("no membership");
    return held;
  };

  beforeAll(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-03T12:00:00Z"));
    h = await harness([
      {
        id: ACAD,
        code: "700044",
        members: [
          { userId: OWNER, role: "owner", status: "active" },
          { userId: MANAGER, role: "manager", status: "active" },
          { userId: STUDENT, role: "student", status: "active" },
          { userId: DESK, role: "student", status: "active" },
          { userId: PLAIN, role: "student", status: "active" },
        ],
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
    plainPlanId = (
      await owner().accessPlan.create({
        name: "Open mat",
        entityIds: [ACAD],
        priceMinor: 3000,
        currency: "EUR",
      })
    ).id;
    bankId = (
      await owner().paymentMethod.save({
        kind: "bank",
        label: "Bank transfer",
        details: "IBAN PT50 0000",
        enabled: true,
      })
    ).id;
    studentAssignment = (
      await owner().accessPlan.assign({
        userId: STUDENT,
        planId,
        startMonth: NOV,
      })
    ).id;
    deskAssignment = (
      await owner().accessPlan.assign({
        userId: DESK,
        planId,
        startMonth: NOV,
      })
    ).id;
    plainAssignment = (
      await owner().accessPlan.assign({
        userId: PLAIN,
        planId: plainPlanId,
        startMonth: NOV,
      })
    ).id;
  });

  afterAll(async () => {
    await h.close();
    vi.useRealTimers();
  });

  it("gives every plan a minimum of 1", async () => {
    const plans = await manager().accessPlan.list();
    expect(plans.map((p) => p.minPeriods)).toEqual([1, 1]);
  });

  it("lets only the owner set the minimum", async () => {
    expect(
      await rejectionCode(
        manager().accessPlan.setMinPeriods({ planId, minPeriods: 2 }),
      ),
    ).toBe("FORBIDDEN");
    expect(
      await rejectionCode(
        owner().accessPlan.setMinPeriods({ planId, minPeriods: 13 }),
      ),
    ).toBe("BAD_REQUEST");
    await owner().accessPlan.setMinPeriods({ planId, minPeriods: 2 });
    const plans = await manager().accessPlan.list();
    expect(plans.find((p) => p.id === planId)?.minPeriods).toBe(2);
  });

  it("lets only the owner create a plan with a minimum", async () => {
    const plan = {
      name: "Competition team",
      entityIds: [ACAD],
      priceMinor: 8000,
      currency: "EUR",
      minPeriods: 3,
    };
    expect(await rejectionCode(manager().accessPlan.create(plan))).toBe(
      "FORBIDDEN",
    );
    const made = await owner().accessPlan.create(plan);
    const plans = await manager().accessPlan.list();
    expect(plans.find((p) => p.id === made.id)?.minPeriods).toBe(3);
    await owner().accessPlan.archive({ id: made.id, archived: true });
  });

  it("shows the minimum to students", async () => {
    const options = await student().studentPlan.options();
    expect(options.plans.find((p) => p.id === planId)?.minPeriods).toBe(2);
    expect((await mine()).upfront?.minMonths).toBe(2);
  });

  it("refuses a first claim below the minimum", async () => {
    expect(
      await rejectionCode(
        student().accessPlan.claimMonth({ assignmentId: studentAssignment }),
      ),
    ).toBe("BAD_REQUEST");
    expect(
      await rejectionCode(
        student().accessPlan.claimMonth({
          assignmentId: studentAssignment,
          months: 1,
          methodId: bankId,
        }),
      ),
    ).toBe("BAD_REQUEST");
    expect(await statuses(studentAssignment)).toEqual([]);
  });

  it("takes a first claim at the minimum", async () => {
    const claimed = await student().accessPlan.claimMonth({
      assignmentId: studentAssignment,
      months: 2,
      methodId: bankId,
      priceMinor: 10000,
      currency: "EUR",
      proofFileId: await uploadProof(h, STUDENT, ACAD),
    });
    expect(claimed).toMatchObject({ claimed: true, month: NOV });
    expect((await statuses(studentAssignment)).map((r) => r.status)).toEqual([
      "reported",
      "reported",
    ]);
  });

  it("refuses staff a first payment below the minimum", async () => {
    expect(
      await rejectionCode(
        manager().accessPlan.markMonth({
          assignmentId: deskAssignment,
          month: NOV,
          paid: true,
        }),
      ),
    ).toBe("BAD_REQUEST");
    expect(
      await rejectionCode(
        manager().accessPlan.recordPurchase({
          assignmentId: deskAssignment,
          months: 1,
        }),
      ),
    ).toBe("BAD_REQUEST");
    expect(await statuses(deskAssignment)).toEqual([]);
  });

  it("takes a renewal of one period after the first payment", async () => {
    await manager().accessPlan.recordPurchase({
      assignmentId: deskAssignment,
      months: 2,
    });
    expect((await mine(desk())).upfront?.minMonths).toBe(1);
    const renewal = await manager().accessPlan.recordPurchase({
      assignmentId: deskAssignment,
      months: 1,
    });
    expect(renewal.firstMonth).toBe("2027-01-01");
    expect((await statuses(deskAssignment)).map((r) => r.status)).toEqual([
      "confirmed",
      "confirmed",
      "confirmed",
    ]);
  });

  it("keeps a plan with minimum 1 as before", async () => {
    await manager().accessPlan.markMonth({
      assignmentId: plainAssignment,
      month: NOV,
      paid: true,
    });
    expect(await statuses(plainAssignment)).toEqual([
      { month: NOV, status: "confirmed" },
    ]);
  });

  it("lets the owner override the minimum on recordPurchase", async () => {
    const overridePlan = (
      await owner().accessPlan.create({
        name: "BJJ Override",
        entityIds: [ACAD],
        priceMinor: 6000,
        currency: "EUR",
        minPeriods: 2,
      })
    ).id;
    const overrideAssignment = (
      await owner().accessPlan.assign({
        userId: PLAIN,
        planId: overridePlan,
        startMonth: NOV,
      })
    ).id;
    expect(
      await rejectionCode(
        manager().accessPlan.recordPurchase({
          assignmentId: overrideAssignment,
          months: 1,
        }),
      ),
    ).toBe("BAD_REQUEST");
    await owner().accessPlan.recordPurchase({
      assignmentId: overrideAssignment,
      months: 1,
    });
    expect(await statuses(overrideAssignment)).toEqual([
      { month: NOV, status: "confirmed" },
    ]);
  });
});
