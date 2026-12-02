import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { eq } from "@matops/db";
import { entity } from "@matops/db/schema";

import type { Harness } from "./helpers";
import { harness, memberId } from "./helpers";

const ACAD = "acad_pay_list";
const OWNER = "u_pay_owner";
const COACH = "u_pay_coach";
const STUDENT = "u_pay_student";

describe("membership.members payment fields", () => {
  let h: Harness;
  let assignmentId: string;

  const owner = () => h.as(OWNER, ACAD);
  const coach = () => h.as(COACH, ACAD);
  const studentPay = async () =>
    (await owner().membership.members()).find(
      (r) => r.memberId === memberId(ACAD, STUDENT),
    )?.pay;

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-09-15T12:00:00Z"));
    h = await harness([
      {
        id: ACAD,
        code: "701690",
        members: [
          { userId: OWNER, role: "owner", status: "active" },
          { userId: COACH, role: "instructor", status: "active" },
          { userId: STUDENT, role: "student", status: "active" },
        ],
      },
    ]);
    const planId = (
      await owner().accessPlan.create({
        name: "Unlimited",
        entityIds: [ACAD],
        priceMinor: 8000,
        currency: "EUR",
      })
    ).id;
    await owner().accessPlan.setPolicy({
      graceDays: 7,
      calendarTimeZone: "UTC",
    });
    assignmentId = (
      await owner().accessPlan.assign({
        userId: STUDENT,
        planId,
        startMonth: "2026-09-01",
      })
    ).id;
    await h.exec
      .update(entity)
      .set({ membershipEnforcedAt: new Date() })
      .where(eq(entity.id, ACAD));
  });

  afterEach(async () => {
    await h.close();
    vi.useRealTimers();
  });

  it("gives the owner the plan, deadline and an unpaid period", async () => {
    const pay = await studentPay();
    expect(pay).toMatchObject({
      planName: "Unlimited",
      paid: false,
      claimed: false,
      paymentRequired: true,
      paidOn: null,
      validUntil: null,
      amount: { priceMinor: 8000, currency: "EUR" },
    });
    expect(pay?.deadline).toBeInstanceOf(Date);
  });

  it("gives the owner paid on and valid until once the period is paid", async () => {
    await owner().accessPlan.markMonth({
      assignmentId,
      month: "2026-09-01",
      paid: true,
    });
    const pay = await studentPay();
    expect(pay?.paid).toBe(true);
    expect(pay?.paidOn).toBe("2026-09-15");
    expect(pay?.validUntil).toEqual(expect.any(String));
  });

  it("returns no payment data to an instructor", async () => {
    await owner().accessPlan.markMonth({
      assignmentId,
      month: "2026-09-01",
      paid: true,
    });
    const rows = await coach().membership.members();
    const row = rows.find((r) => r.memberId === memberId(ACAD, STUDENT));
    expect(row).toBeDefined();
    expect(row?.pay).toBeNull();
    expect(row?.membership).toBeNull();
  });
});
