import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { eq } from "@matops/db";
import { accessAssignment, entity, membershipMonth } from "@matops/db/schema";

import type { Harness } from "./helpers";
import { harness, rejectionCode, seedClasses, uploadProof } from "./helpers";

const ACAD = "acad_keep_until";
const OWNER = "u_keep_owner";
const MANAGER = "u_keep_manager";
const STUDENT = "u_keep_student";
const OTHER = "u_keep_other";
const DESK = "u_keep_desk";
const PLAIN = "u_keep_plain";
const LATE = "u_keep_late";
const MIN = "u_keep_min";
const AFTER_KEEP = "00000000-0000-4000-8000-0000000e0001";
const NOV = "2026-11-01";
const KEEP_UNTIL = "2027-01-31";
const NOT_COVERED = /^Choose a membership to book classes at /;
const NOTICE =
  "Your plan, Founders, ends on 31 Jan 2027. After that, choose a new plan.";

describe("members keep it until", () => {
  let h: Harness;
  let planId: string;
  let plainPlanId: string;
  let bankId: string;
  let studentAssignment: string;
  let otherAssignment: string;
  let deskAssignment: string;
  let plainAssignment: string;
  let minAssignment: string;

  const owner = () => h.as(OWNER, ACAD);
  const manager = () => h.as(MANAGER, ACAD);
  const as = (userId: string) => h.as(userId, ACAD);
  const mine = async (userId: string) => {
    const held = (await as(userId).accessPlan.mine()).memberships[0];
    if (!held) throw new Error("no membership");
    return held;
  };
  const refusal = async (promise: Promise<unknown>) => {
    try {
      await promise;
    } catch (e) {
      return (e as Error).message;
    }
    return null;
  };
  const listed = async () =>
    (await manager().accessPlan.list()).find((p) => p.id === planId);
  const statuses = async (assignmentId: string) =>
    (
      await h.exec
        .select({ status: membershipMonth.status })
        .from(membershipMonth)
        .where(eq(membershipMonth.assignmentId, assignmentId))
    ).map((m) => m.status);

  beforeAll(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-03T12:00:00Z"));
    h = await harness([
      {
        id: ACAD,
        code: "700056",
        members: [
          { userId: OWNER, role: "owner", status: "active" },
          { userId: MANAGER, role: "manager", status: "active" },
          { userId: STUDENT, role: "student", status: "active" },
          { userId: OTHER, role: "student", status: "active" },
          { userId: DESK, role: "student", status: "active" },
          { userId: PLAIN, role: "student", status: "active" },
          { userId: LATE, role: "student", status: "active" },
          { userId: MIN, role: "student", status: "active" },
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
        name: "Founders",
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
    await owner().accessPlan.setSaleDates({
      planId,
      onSaleFrom: null,
      onSaleUntil: "2026-11-30",
    });
    const assign = async (userId: string, plan: string) =>
      (
        await owner().accessPlan.assign({
          userId,
          planId: plan,
          startMonth: NOV,
        })
      ).id;
    studentAssignment = await assign(STUDENT, planId);
    otherAssignment = await assign(OTHER, planId);
    deskAssignment = await assign(DESK, planId);
    plainAssignment = await assign(PLAIN, plainPlanId);
    const minPlanId = (
      await owner().accessPlan.create({
        name: "Founders three",
        entityIds: [ACAD],
        priceMinor: 5000,
        currency: "EUR",
      })
    ).id;
    await owner().accessPlan.setSaleDates({
      planId: minPlanId,
      onSaleFrom: null,
      onSaleUntil: "2026-11-30",
    });
    await owner().accessPlan.setKeepUntil({
      planId: minPlanId,
      membersKeepUntil: KEEP_UNTIL,
    });
    await owner().accessPlan.setMinPeriods({
      planId: minPlanId,
      minPeriods: 3,
    });
    minAssignment = await assign(MIN, minPlanId);
  });

  afterAll(async () => {
    await h.close();
    vi.useRealTimers();
  });

  it("lets only the owner set the date", async () => {
    expect((await listed())?.membersKeepUntil).toBeNull();
    expect(
      await rejectionCode(
        manager().accessPlan.setKeepUntil({
          planId,
          membersKeepUntil: KEEP_UNTIL,
        }),
      ),
    ).toBe("FORBIDDEN");
    await owner().accessPlan.setKeepUntil({
      planId,
      membersKeepUntil: KEEP_UNTIL,
    });
    expect((await listed())?.membersKeepUntil).toBe(KEEP_UNTIL);
  });

  it("refuses a date before the last day on sale", async () => {
    const message =
      "Members keep it until cannot be before the last day on sale.";
    expect(
      await refusal(
        owner().accessPlan.setKeepUntil({
          planId,
          membersKeepUntil: "2026-11-29",
        }),
      ),
    ).toBe(message);
    expect(
      await refusal(
        owner().accessPlan.setSaleDates({
          planId,
          onSaleFrom: null,
          onSaleUntil: "2027-02-01",
        }),
      ),
    ).toBe(message);
    expect((await listed())?.membersKeepUntil).toBe(KEEP_UNTIL);
    expect((await listed())?.onSaleUntil).toBe("2026-11-30");
  });

  it("shows the end date to the student and to staff", async () => {
    expect((await mine(STUDENT)).endNotice).toBe(NOTICE);
    const held = await owner().accessPlan.forUser({ userId: STUDENT });
    expect(held[0]?.keepUntilLabel).toBe("31 Jan 2027");
    expect((await mine(PLAIN)).endNotice).toBeNull();
  });

  it("takes a payment past the date while the plan is on sale", async () => {
    expect((await mine(STUDENT)).upfront?.maxMonths).toBe(12);
    const claimed = await as(STUDENT).accessPlan.claimMonth({
      assignmentId: studentAssignment,
      months: 4,
      methodId: bankId,
      priceMinor: 20000,
      currency: "EUR",
      proofFileId: await uploadProof(h, STUDENT, ACAD),
    });
    expect(claimed).toMatchObject({ claimed: true, month: NOV });
  });

  it("after the sale, refuses a student claim past the date", async () => {
    vi.setSystemTime(new Date("2026-12-05T12:00:00Z"));
    expect((await mine(OTHER)).upfront?.maxMonths).toBe(2);
    expect(
      await rejectionCode(
        as(OTHER).accessPlan.claimMonth({
          assignmentId: otherAssignment,
          months: 3,
          methodId: bankId,
          proofFileId: await uploadProof(h, OTHER, ACAD),
        }),
      ),
    ).toBe("BAD_REQUEST");
    const claimed = await as(OTHER).accessPlan.claimMonth({
      assignmentId: otherAssignment,
      months: 2,
      methodId: bankId,
      priceMinor: 10000,
      currency: "EUR",
      proofFileId: await uploadProof(h, OTHER, ACAD),
    });
    expect(claimed.claimed).toBe(true);
  });

  it("after the sale, refuses staff a payment past the date", async () => {
    expect(
      await rejectionCode(
        manager().accessPlan.recordPurchase({
          assignmentId: deskAssignment,
          months: 3,
        }),
      ),
    ).toBe("BAD_REQUEST");
    await manager().accessPlan.recordPurchase({
      assignmentId: deskAssignment,
      months: 2,
    });
    expect(
      await rejectionCode(
        manager().accessPlan.recordPurchase({
          assignmentId: deskAssignment,
          months: 1,
        }),
      ),
    ).toBe("BAD_REQUEST");
    expect(
      await rejectionCode(
        manager().accessPlan.markMonth({
          assignmentId: deskAssignment,
          month: "2027-02-01",
          paid: true,
        }),
      ),
    ).toBe("BAD_REQUEST");
    expect(await statuses(deskAssignment)).toEqual(["confirmed", "confirmed"]);
  });

  it("lowers the minimum to the periods left before the date", async () => {
    const upfront = (await mine(MIN)).upfront;
    expect(upfront?.minMonths).toBe(2);
    expect(upfront?.maxMonths).toBe(2);
    expect(
      await refusal(
        manager().accessPlan.recordPurchase({
          assignmentId: minAssignment,
          months: 1,
        }),
      ),
    ).toMatch(/^The first payment on this plan covers at least /);
    await manager().accessPlan.recordPurchase({
      assignmentId: minAssignment,
      months: 2,
    });
    expect(await statuses(minAssignment)).toEqual(["confirmed", "confirmed"]);
  });

  it("tells a paid student why a class after the date is refused", async () => {
    await seedClasses(h.pg, [
      {
        id: AFTER_KEEP,
        academyId: ACAD,
        instructorId: OWNER,
        startsInMinutes: 60,
      },
    ]);
    await h.pg.query('UPDATE "class" SET starts_at = $1 WHERE id = $2', [
      "2027-02-05T18:00:00Z",
      AFTER_KEEP,
    ]);
    await h.exec
      .update(entity)
      .set({ bookingWindowDays: 90 })
      .where(eq(entity.id, ACAD));
    expect(await refusal(as(DESK).booking.book({ classId: AFTER_KEEP }))).toBe(
      "Your plan ends on 31 Jan 2027. You can book classes up to that day.",
    );
  });

  it("keeps a plan with no date as before", async () => {
    await manager().accessPlan.recordPurchase({
      assignmentId: plainAssignment,
      months: 6,
    });
    expect(await statuses(plainAssignment)).toHaveLength(6);
  });

  it("ends the membership after the date and the last paid period", async () => {
    vi.setSystemTime(new Date("2027-02-02T12:00:00Z"));
    const access = await as(DESK).booking.access();
    expect(access.locked).toBe(true);
    expect(access.message).toMatch(NOT_COVERED);
    expect((await as(DESK).accessPlan.mine()).banner?.kind).toBe("choose_plan");
    expect((await as(STUDENT).booking.access()).locked).toBe(false);
  });

  it("lets the student choose a new plan and keeps the old one", async () => {
    const next = await as(DESK).studentPlan.choose({ planId: plainPlanId });
    expect(next.created).toBe(true);
    const [old] = await h.exec
      .select({ status: accessAssignment.status })
      .from(accessAssignment)
      .where(eq(accessAssignment.id, deskAssignment));
    expect(old?.status).toBe("cancelled");
    expect(await statuses(deskAssignment)).toEqual(["confirmed", "confirmed"]);
  });

  it("still lets staff give the plan as an exception", async () => {
    const made = await owner().accessPlan.assign({ userId: LATE, planId });
    await manager().accessPlan.recordPurchase({
      assignmentId: made.id,
      months: 2,
    });
    expect(await statuses(made.id)).toEqual(["confirmed", "confirmed"]);
    const held = await owner().accessPlan.forUser({ userId: LATE });
    expect(held[0]?.keepUntilLabel).toBeNull();
  });

  it("clears the date", async () => {
    await owner().accessPlan.setKeepUntil({ planId, membersKeepUntil: null });
    expect((await listed())?.membersKeepUntil).toBeNull();
  });
});
