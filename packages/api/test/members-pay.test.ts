import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { eq } from "@matops/db";
import { entity } from "@matops/db/schema";

import type { Harness } from "./helpers";
import { harness, memberId } from "./helpers";

const ACAD = "acad_pay_list";
const OWNER = "u_pay_owner";
const COACH = "u_pay_coach";
const STUDENT = "u_pay_student";
const MANAGER = "u_pay_manager";
const WEEKLY = "u_pay_weekly";

describe("membership.members payment fields", () => {
  let h: Harness;
  let assignmentId: string;
  let planId: string;

  const owner = () => h.as(OWNER, ACAD);
  const coach = () => h.as(COACH, ACAD);
  const payOf = async (userId: string, as = owner()) =>
    (await as.membership.members()).find(
      (r) => r.memberId === memberId(ACAD, userId),
    )?.pay;
  const studentPay = () => payOf(STUDENT);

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
          { userId: MANAGER, role: "manager", status: "active" },
          { userId: WEEKLY, role: "student", status: "active" },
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

  it("gives a manager the payment data", async () => {
    const pay = await payOf(STUDENT, h.as(MANAGER, ACAD));
    expect(pay).toMatchObject({ planName: "Unlimited", paid: false });
  });

  it("returns no payment data to the owner while payments are off", async () => {
    await h.exec
      .update(entity)
      .set({ membershipEnforcedAt: null })
      .where(eq(entity.id, ACAD));
    const row = (await owner().membership.members()).find(
      (r) => r.memberId === memberId(ACAD, STUDENT),
    );
    expect(row?.pay).toBeNull();
    expect(row?.membership).toBeNull();
  });

  it("shows a reported period as claimed and not paid", async () => {
    const cashId = (
      await owner().paymentMethod.save({
        kind: "cash",
        label: "Cash",
        details: "",
        enabled: true,
      })
    ).id;
    await h.as(STUDENT, ACAD).accessPlan.claimMonth({
      assignmentId,
      methodId: cashId,
      cashPaidTo: OWNER,
      cashPaidOn: "2026-09-14",
    });
    expect(await studentPay()).toMatchObject({ claimed: true, paid: false });
  });

  it("ends a paid period of 4 weeks 28 days after it starts", async () => {
    await owner().accessPlan.setPolicy({
      graceDays: 7,
      calendarTimeZone: "UTC",
      periodMode: "rolling",
      periodWeeks: 4,
    });
    const { id } = await owner().accessPlan.assign({ userId: WEEKLY, planId });
    const before = await payOf(WEEKLY);
    expect(before?.periodStart).toBe("2026-09-15");
    await owner().accessPlan.markMonth({
      assignmentId: id,
      month: "2026-09-15",
      paid: true,
    });
    expect(await payOf(WEEKLY)).toMatchObject({
      paid: true,
      validUntil: "2026-10-12",
    });
  });

  it("shows the unpaid membership when a person holds two", async () => {
    await owner().accessPlan.markMonth({
      assignmentId,
      month: "2026-09-01",
      paid: true,
    });
    const openMatId = (
      await owner().accessPlan.create({
        name: "Open mat",
        entityIds: [ACAD],
        priceMinor: 3000,
        currency: "EUR",
      })
    ).id;
    await owner().accessPlan.assign({
      userId: STUDENT,
      planId: openMatId,
      startMonth: "2026-09-01",
    });
    expect(await studentPay()).toMatchObject({
      planName: "Open mat",
      paid: false,
    });
  });
});
