import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { eq } from "@matops/db";
import { entity } from "@matops/db/schema";

import type { Harness } from "./helpers";
import { harness, rejectionCode, seedClasses } from "./helpers";

const ACAD = "acad_class_pack";
const OWNER = "u_pack_owner";
const MANAGER = "u_pack_manager";
const BUYER = "u_pack_buyer";
const RECORDED = "u_pack_recorded";
const IN_PACK = "00000000-0000-4000-8000-0000000d0001";
const AFTER_PACK = "00000000-0000-4000-8000-0000000d0002";

describe("class pack plans (ADR 172)", () => {
  let h: Harness;
  let packId: string;
  let cashId: string;

  const owner = () => h.as(OWNER, ACAD);
  const manager = () => h.as(MANAGER, ACAD);
  const buyer = () => h.as(BUYER, ACAD);
  const refusal = async (promise: Promise<unknown>) => {
    try {
      await promise;
    } catch (e) {
      return (e as Error).message;
    }
    return null;
  };
  const held = async (userId: string) => {
    const membership = (await h.as(userId, ACAD).accessPlan.mine())
      .memberships[0];
    if (!membership) throw new Error("no membership");
    return membership;
  };

  beforeAll(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-15T12:00:00Z"));
    h = await harness([
      {
        id: ACAD,
        code: "700046",
        members: [
          { userId: OWNER, role: "owner", status: "active" },
          { userId: MANAGER, role: "manager", status: "active" },
          { userId: BUYER, role: "student", status: "active" },
          { userId: RECORDED, role: "student", status: "active" },
        ],
      },
    ]);
    await seedClasses(
      h.pg,
      [IN_PACK, AFTER_PACK].map((id) => ({
        id,
        academyId: ACAD,
        instructorId: OWNER,
        startsInMinutes: 60,
      })),
    );
    const starts: [string, string][] = [
      [IN_PACK, "2026-11-20T18:00:00Z"],
      [AFTER_PACK, "2026-12-20T18:00:00Z"],
    ];
    for (const [id, at] of starts) {
      await h.pg.query('UPDATE "class" SET starts_at = $1 WHERE id = $2', [
        at,
        id,
      ]);
    }
    await h.exec
      .update(entity)
      .set({ membershipEnforcedAt: new Date(), bookingWindowDays: 60 })
      .where(eq(entity.id, ACAD));
    await owner().accessPlan.setPolicy({
      graceDays: 7,
      calendarTimeZone: "UTC",
    });
    cashId = (
      await owner().paymentMethod.save({
        kind: "cash",
        label: "Cash",
        details: "",
        enabled: true,
      })
    ).id;
  });

  afterAll(async () => {
    await h.close();
    vi.useRealTimers();
  });

  it("lets only the owner create a pack, with no discount or minimum", async () => {
    const pack = { classes: 10, weeks: 4 };
    expect(
      await rejectionCode(
        manager().accessPlan.create({
          name: "Ten classes",
          entityIds: [ACAD],
          priceMinor: 6000,
          currency: "EUR",
          pack,
        }),
      ),
    ).toBe("FORBIDDEN");
    expect(
      await rejectionCode(
        owner().accessPlan.create({
          name: "Ten classes",
          entityIds: [ACAD],
          priceMinor: 6000,
          currency: "EUR",
          pack,
          minPeriods: 3,
        }),
      ),
    ).toBe("BAD_REQUEST");
    packId = (
      await owner().accessPlan.create({
        name: "Ten classes",
        entityIds: [ACAD],
        priceMinor: 6000,
        currency: "EUR",
        pack,
      })
    ).id;
    await owner().accessPlan.create({
      name: "Monthly",
      entityIds: [ACAD],
      priceMinor: 8000,
      currency: "EUR",
    });
    const plans = await manager().accessPlan.list();
    expect(plans.map((p) => [p.name, p.pack])).toEqual([
      ["Monthly", null],
      ["Ten classes", pack],
    ]);
  });

  it("refuses a discount, a minimum and a class limit on a pack", async () => {
    const calls = [
      () => owner().accessPlan.setMinPeriods({ planId: packId, minPeriods: 2 }),
      () =>
        owner().accessPlan.setClassLimit({
          planId: packId,
          classesPerPeriod: 4,
        }),
      () =>
        owner().accessPlan.setDiscount({
          planId: packId,
          rule: { fromMonths: 2, percent: 10, monthMinor: null },
        }),
    ];
    for (const call of calls) {
      expect(await rejectionCode(call())).toBe("BAD_REQUEST");
    }
  });

  it("offers the pack to students with its classes and weeks", async () => {
    const offered = (await buyer().studentPlan.options()).plans.find(
      (p) => p.id === packId,
    );
    expect([offered?.pack, offered?.cardLink]).toEqual([
      { classes: 10, weeks: 4 },
      false,
    ]);
  });

  it("books once staff confirm the student's cash payment", async () => {
    const { assignmentId } = await buyer().studentPlan.choose({
      planId: packId,
    });
    const chosen = await held(BUYER);
    expect([
      chosen.packClasses,
      chosen.upfront,
      chosen.cardPaymentUrl,
      chosen.endMonth,
    ]).toEqual([10, null, null, "2026-12-13"]);
    expect(
      await rejectionCode(buyer().booking.book({ classId: IN_PACK })),
    ).toBe("PRECONDITION_FAILED");

    await buyer().accessPlan.claimMonth({
      assignmentId,
      methodId: cashId,
      cashPaidTo: OWNER,
      cashPaidOn: "2026-11-12",
    });
    expect(
      await rejectionCode(buyer().booking.book({ classId: IN_PACK })),
    ).toBe("PRECONDITION_FAILED");

    const claim = (await manager().accessPlan.claims()).find(
      (c) => c.assignmentId === assignmentId,
    );
    expect([claim?.confirm.startsOn, claim?.confirm.maxMonths]).toEqual([
      "2026-11-12",
      1,
    ]);
    await manager().accessPlan.confirmClaim({
      assignmentId,
      month: claim?.month ?? "",
    });

    const paid = await held(BUYER);
    expect([paid.month, paid.paid, paid.endMonth, paid.validUntil]).toEqual([
      "2026-11-12",
      true,
      "2026-12-10",
      "2026-12-09",
    ]);
    expect((await buyer().booking.book({ classId: IN_PACK })).ok).toBe(true);
  });

  it("refuses a class after the pack ends with a clear message", async () => {
    expect(await refusal(buyer().booking.book({ classId: AFTER_PACK }))).toBe(
      "Your class pack is valid until 9 Dec 2026. Choose a new plan to book classes after that.",
    );
  });

  it("records a pack as one payment from the paid on day", async () => {
    const { assignmentId } = await h
      .as(RECORDED, ACAD)
      .studentPlan.choose({ planId: packId });
    expect(
      await rejectionCode(
        manager().accessPlan.recordPurchase({ assignmentId, months: 2 }),
      ),
    ).toBe("PRECONDITION_FAILED");

    await owner().accessPlan.recordPurchase({
      assignmentId,
      months: 1,
      paidOn: "2026-11-14",
    });
    const recorded = await held(RECORDED);
    expect([recorded.month, recorded.paid, recorded.endMonth]).toEqual([
      "2026-11-14",
      true,
      "2026-12-12",
    ]);

    expect(
      await rejectionCode(
        owner().accessPlan.recordPurchase({
          assignmentId,
          months: 1,
          paidOn: "2026-11-15",
        }),
      ),
    ).toBe("CONFLICT");
    expect(
      await rejectionCode(
        manager().accessPlan.recordPurchase({ assignmentId, months: 1 }),
      ),
    ).toBe("CONFLICT");
  });

  it("starts a new pack once the old one has ended", async () => {
    vi.setSystemTime(new Date("2026-12-11T12:00:00Z"));
    expect((await buyer().accessPlan.mine()).memberships).toEqual([]);
    expect(await refusal(buyer().booking.book({ classId: AFTER_PACK }))).toBe(
      "Your pack has ended. It was valid until 9 Dec 2026. Choose a new plan to book classes.",
    );

    await buyer().studentPlan.choose({ planId: packId });
    const next = await held(BUYER);
    expect([next.month, next.endMonth, next.paid]).toEqual([
      "2026-12-11",
      "2027-01-08",
      false,
    ]);
  });

  it("starts a pack a manager records on the day it is paid", async () => {
    vi.setSystemTime(new Date("2026-12-14T12:00:00Z"));
    const { assignmentId } = await held(BUYER);
    await manager().accessPlan.recordPurchase({ assignmentId, months: 1 });
    const recorded = await held(BUYER);
    expect([recorded.month, recorded.endMonth, recorded.paid]).toEqual([
      "2026-12-14",
      "2027-01-11",
      true,
    ]);
  });
});
