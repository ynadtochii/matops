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

const ACAD = "acad_pack_count";
const OWNER = "u_count_owner";
const STUDENT = "u_count_student";
const DESKER = "u_count_desker";
const ENDER = "u_count_ender";
const RUNNING = "00000000-0000-4000-8000-0000000e0001";
const C1 = "00000000-0000-4000-8000-0000000e0002";
const C2 = "00000000-0000-4000-8000-0000000e0003";
const C3 = "00000000-0000-4000-8000-0000000e0004";
const AFTER = "00000000-0000-4000-8000-0000000e0005";
const USED_UP = "Your pack is used up. Ask your gym about a new plan.";

describe("pack class count", () => {
  let h: Harness;
  let packId: string;

  const owner = () => h.as(OWNER, ACAD);
  const desk = () => h.as("nobody", null).desk;
  const refusal = async (promise: Promise<unknown>) => {
    try {
      await promise;
    } catch (e) {
      return (e as Error).message;
    }
    return null;
  };
  const buyPack = async (userId: string) => {
    const { assignmentId } = await h
      .as(userId, ACAD)
      .studentPlan.choose({ planId: packId });
    await owner().accessPlan.recordPurchase({
      assignmentId,
      months: 1,
      paidOn: "2026-11-14",
    });
  };
  const classesOf = async (userId: string) => ({
    student: (await h.as(userId, ACAD).accessPlan.mine()).memberships[0]
      ?.classes,
    staff: Object.values(
      await owner().accessPlan.packClassesFor({ userId }),
    )[0],
  });

  beforeAll(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-15T12:00:00Z"));
    resetRateLimits();
    h = await harness([
      {
        id: ACAD,
        code: "700047",
        members: [
          { userId: OWNER, role: "owner", status: "active" },
          { userId: STUDENT, role: "student", status: "active" },
          { userId: DESKER, role: "student", status: "active" },
          { userId: ENDER, role: "student", status: "active" },
        ],
      },
    ]);
    await seedClasses(
      h.pg,
      [RUNNING, C1, C2, C3, AFTER].map((id) => ({
        id,
        academyId: ACAD,
        instructorId: OWNER,
        startsInMinutes: 60,
      })),
    );
    const starts: [string, string][] = [
      [RUNNING, "2026-11-15T11:50:00Z"],
      [C1, "2026-11-16T18:00:00Z"],
      [C2, "2026-11-17T18:00:00Z"],
      [C3, "2026-11-18T18:00:00Z"],
      [AFTER, "2026-12-20T18:00:00Z"],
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
    await owner().paymentMethod.save({
      kind: "cash",
      label: "Cash",
      details: "",
      enabled: true,
    });
    packId = (
      await owner().accessPlan.create({
        name: "Two classes",
        entityIds: [ACAD],
        priceMinor: 2000,
        currency: "EUR",
        pack: { classes: 2, weeks: 4 },
      })
    ).id;
    await buyPack(STUDENT);
    await buyPack(DESKER);
    await buyPack(ENDER);
  });

  afterAll(async () => {
    await h.close();
    vi.useRealTimers();
  });

  it("shows every class left before any is used", async () => {
    expect(await classesOf(STUDENT)).toEqual({
      student: { used: 0, limit: 2 },
      staff: { used: 0, limit: 2 },
    });
  });

  it("refuses the class after the pack is used up", async () => {
    await h.as(STUDENT, ACAD).booking.book({ classId: C1 });
    await h.as(STUDENT, ACAD).booking.book({ classId: C2 });
    expect(
      await refusal(h.as(STUDENT, ACAD).booking.book({ classId: C3 })),
    ).toBe(USED_UP);
    expect(
      await rejectionCode(h.as(STUDENT, ACAD).booking.book({ classId: C3 })),
    ).toBe("PRECONDITION_FAILED");
    expect(await classesOf(STUDENT)).toEqual({
      student: { used: 2, limit: 2 },
      staff: { used: 2, limit: 2 },
    });
  });

  it("gives a class back when a booking is cancelled", async () => {
    await h.as(STUDENT, ACAD).booking.cancel({ classId: C1 });
    expect(await classesOf(STUDENT)).toEqual({
      student: { used: 1, limit: 2 },
      staff: { used: 1, limit: 2 },
    });
    expect((await h.as(STUDENT, ACAD).booking.book({ classId: C3 })).ok).toBe(
      true,
    );
  });

  it("refuses the desk check-in when the pack is used up", async () => {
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
    expect((await classesOf(DESKER)).staff).toEqual({ used: 3, limit: 2 });
  });

  it("refuses a pack past its end date with classes left", async () => {
    vi.setSystemTime(new Date("2026-12-13T12:00:00Z"));
    expect(
      await refusal(h.as(ENDER, ACAD).booking.book({ classId: AFTER })),
    ).toBe(
      "Your pack has ended. It was valid until 11 Dec 2026. Choose a new plan to book classes.",
    );
  });
});
