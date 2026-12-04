import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { eq } from "@matops/db";
import { entity } from "@matops/db/schema";

import type { Harness } from "./helpers";
import { resetRateLimits } from "../src/rate-limit";
import {
  harness,
  memberId,
  personId,
  rejectionCode,
  seedClasses,
} from "./helpers";

const ACAD = "acad_class_limit";
const OWNER = "u_limit_owner";
const MANAGER = "u_limit_manager";
const STUDENT = "u_limit_student";
const DESKER = "u_limit_desker";
const PLAIN = "u_limit_plain";
const NOV = "2026-11-01";
const RUNNING = "00000000-0000-4000-8000-0000000c0001";
const C1 = "00000000-0000-4000-8000-0000000c0002";
const C2 = "00000000-0000-4000-8000-0000000c0003";
const C3 = "00000000-0000-4000-8000-0000000c0004";
const NEXT = "00000000-0000-4000-8000-0000000c0005";
const CANCELLED = "00000000-0000-4000-8000-0000000c0006";
const USED_UP = "2 of 2 classes used this period.";

describe("class limit per period", () => {
  let h: Harness;
  let planId: string;
  let unlimitedId: string;

  const owner = () => h.as(OWNER, ACAD);
  const manager = () => h.as(MANAGER, ACAD);
  const student = () => h.as(STUDENT, ACAD);
  const desk = () => h.as("nobody", null).desk;
  const refusal = async (promise: Promise<unknown>) => {
    try {
      await promise;
    } catch (e) {
      return (e as Error).message;
    }
    return null;
  };
  const enforce = (on: boolean) =>
    h.exec
      .update(entity)
      .set({ membershipEnforcedAt: on ? new Date() : null })
      .where(eq(entity.id, ACAD));
  const assignPaid = async (userId: string, plan: string) => {
    const assignmentId = (
      await owner().accessPlan.assign({ userId, planId: plan, startMonth: NOV })
    ).id;
    await owner().accessPlan.markMonth({
      assignmentId,
      month: NOV,
      paid: true,
    });
  };

  beforeAll(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-03T12:00:00Z"));
    resetRateLimits();
    h = await harness([
      {
        id: ACAD,
        code: "700045",
        members: [
          { userId: OWNER, role: "owner", status: "active" },
          { userId: MANAGER, role: "manager", status: "active" },
          { userId: STUDENT, role: "student", status: "active" },
          { userId: DESKER, role: "student", status: "active" },
          { userId: PLAIN, role: "student", status: "active" },
        ],
      },
    ]);
    await seedClasses(
      h.pg,
      [RUNNING, C1, C2, C3, NEXT, CANCELLED].map((id) => ({
        id,
        academyId: ACAD,
        instructorId: OWNER,
        startsInMinutes: 60,
      })),
    );
    const starts: [string, string][] = [
      [RUNNING, "2026-11-03T11:50:00Z"],
      [C1, "2026-11-04T18:00:00Z"],
      [C2, "2026-11-05T18:00:00Z"],
      [C3, "2026-11-06T18:00:00Z"],
      [NEXT, "2026-12-02T18:00:00Z"],
      [CANCELLED, "2026-11-07T18:00:00Z"],
    ];
    for (const [id, at] of starts) {
      await h.pg.query('UPDATE "class" SET starts_at = $1 WHERE id = $2', [
        at,
        id,
      ]);
    }
    await h.exec
      .update(entity)
      .set({ bookingWindowDays: 60 })
      .where(eq(entity.id, ACAD));
    await enforce(true);
    await owner().accessPlan.setPolicy({
      graceDays: 7,
      calendarTimeZone: "UTC",
    });
    planId = (
      await owner().accessPlan.create({
        name: "Two a month",
        entityIds: [ACAD],
        priceMinor: 4000,
        currency: "EUR",
      })
    ).id;
    unlimitedId = (
      await owner().accessPlan.create({
        name: "Unlimited",
        entityIds: [ACAD],
        priceMinor: 8000,
        currency: "EUR",
      })
    ).id;
    await assignPaid(STUDENT, planId);
    await assignPaid(DESKER, planId);
    await assignPaid(PLAIN, unlimitedId);
  });

  afterAll(async () => {
    await h.close();
    vi.useRealTimers();
  });

  it("starts every plan with no limit", async () => {
    const plans = await manager().accessPlan.list();
    expect(plans.map((p) => p.classesPerPeriod)).toEqual([null, null]);
  });

  it("lets only the owner set, change and clear the limit", async () => {
    expect(
      await rejectionCode(
        manager().accessPlan.setClassLimit({ planId, classesPerPeriod: 2 }),
      ),
    ).toBe("FORBIDDEN");
    expect(
      await rejectionCode(
        owner().accessPlan.setClassLimit({ planId, classesPerPeriod: 0 }),
      ),
    ).toBe("BAD_REQUEST");
    const limitOf = async () =>
      (await manager().accessPlan.list()).find((p) => p.id === planId)
        ?.classesPerPeriod;
    await owner().accessPlan.setClassLimit({ planId, classesPerPeriod: 5 });
    expect(await limitOf()).toBe(5);
    await owner().accessPlan.setClassLimit({ planId, classesPerPeriod: null });
    expect(await limitOf()).toBeNull();
    await owner().accessPlan.setClassLimit({ planId, classesPerPeriod: 2 });
    expect(await limitOf()).toBe(2);
  });

  it("refuses the class after the limit with the used count", async () => {
    await student().booking.book({ classId: C1 });
    await student().booking.book({ classId: C2 });
    expect(await refusal(student().booking.book({ classId: C3 }))).toBe(
      USED_UP,
    );
    expect(await rejectionCode(student().booking.book({ classId: C3 }))).toBe(
      "PRECONDITION_FAILED",
    );
  });

  it("lets a booked class be booked again at the limit", async () => {
    expect((await student().booking.book({ classId: C2 })).ok).toBe(true);
  });

  it("does not count a cancelled class", async () => {
    await h.pg.query(`UPDATE "class" SET status = 'cancelled' WHERE id = $1`, [
      CANCELLED,
    ]);
    await h.pg.query(
      `INSERT INTO class_participation (academy_id, class_id, student_id, booking_status, booking_tier)
       VALUES ($1, $2, $3, 'booked', 'confirmed')`,
      [ACAD, CANCELLED, STUDENT],
    );
    expect((await student().accessPlan.mine()).memberships[0]?.classes).toEqual(
      { used: 2, limit: 2 },
    );
  });

  it("opens a place again after a cancellation", async () => {
    await student().booking.cancel({ classId: C1 });
    expect((await student().accessPlan.mine()).memberships[0]?.classes).toEqual(
      { used: 1, limit: 2 },
    );
    expect((await student().booking.book({ classId: C3 })).ok).toBe(true);
  });

  it("starts the count again in the next period", async () => {
    expect((await student().booking.book({ classId: NEXT })).ok).toBe(true);
  });

  it("refuses the desk check-in at the limit", async () => {
    await h.as(DESKER, ACAD).booking.book({ classId: C1 });
    await h.as(DESKER, ACAD).booking.book({ classId: C2 });
    const token = (await owner().desk.link()).token;
    expect(
      await refusal(
        desk().checkIn({
          token,
          classId: RUNNING,
          memberId: memberId(ACAD, DESKER),
        }),
      ),
    ).toBe(USED_UP);
  });

  it("never blocks staff marking the roster", async () => {
    await owner().attendance.addWalkIn({ classId: RUNNING, personId: DESKER });
    const res = await h.pg.query<{ attendance_status: string }>(
      `SELECT attendance_status FROM class_participation WHERE class_id = $1 AND (student_id = $2 OR person_id = $3)`,
      [RUNNING, DESKER, personId(ACAD, DESKER)],
    );
    expect(res.rows[0]?.attendance_status).toBe("present");
  });

  it("does not limit a plan with no limit", async () => {
    for (const classId of [C1, C2, C3]) {
      expect((await h.as(PLAIN, ACAD).booking.book({ classId })).ok).toBe(true);
    }
    expect(
      (await h.as(PLAIN, ACAD).accessPlan.mine()).memberships[0]?.classes,
    ).toBeNull();
  });

  it("counts nothing while the academy takes no payment", async () => {
    await enforce(false);
    expect((await h.as(DESKER, ACAD).booking.book({ classId: C3 })).ok).toBe(
      true,
    );
    expect(
      (await h.as(DESKER, ACAD).accessPlan.mine()).memberships[0]?.classes,
    ).toBeNull();
  });
});
