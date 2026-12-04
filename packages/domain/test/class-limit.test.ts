import { describe, expect, it } from "vitest";

import type { ClassUse } from "../src/class-limit";
import {
  blockingAllowance,
  classAllowance,
  classesUsedBetween,
  classesUsedText,
  classLimitLabel,
  packClassesUsed,
} from "../src/class-limit";

function use(over: Partial<ClassUse> & { classId: string }): ClassUse {
  return {
    day: "2026-12-10",
    bookingStatus: "booked",
    attendanceStatus: "unmarked",
    classCancelled: false,
    ...over,
  };
}

const period = { from: "2026-12-01", until: "2027-01-01" };

describe("classesUsedBetween", () => {
  it("counts booked and present classes inside the period", () => {
    const uses = [
      use({ classId: "a" }),
      use({ classId: "b", bookingStatus: "none", attendanceStatus: "present" }),
      use({
        classId: "c",
        bookingStatus: "cancelled",
        attendanceStatus: "present",
      }),
    ];
    expect(classesUsedBetween(uses, period.from, period.until)).toBe(3);
  });

  it("skips cancelled bookings and cancelled classes", () => {
    const uses = [
      use({ classId: "a", bookingStatus: "cancelled" }),
      use({ classId: "b", classCancelled: true }),
      use({
        classId: "c",
        classCancelled: true,
        attendanceStatus: "present",
      }),
    ];
    expect(classesUsedBetween(uses, period.from, period.until)).toBe(0);
  });

  it("counts one class once even when booked and present", () => {
    const uses = [
      use({ classId: "a", attendanceStatus: "present" }),
      use({ classId: "a" }),
    ];
    expect(classesUsedBetween(uses, period.from, period.until)).toBe(1);
  });

  it("keeps the first day and drops the day the next period starts", () => {
    const uses = [
      use({ classId: "a", day: "2026-11-30" }),
      use({ classId: "b", day: "2026-12-01" }),
      use({ classId: "c", day: "2026-12-31" }),
      use({ classId: "d", day: "2027-01-01" }),
    ];
    expect(classesUsedBetween(uses, period.from, period.until)).toBe(2);
  });
});

describe("classAllowance", () => {
  it("allows anything with no limit", () => {
    expect(
      classAllowance({ limit: null, ...period, uses: [use({ classId: "a" })] }),
    ).toEqual({ limit: null, used: 1, left: null, allowed: true });
  });

  it("allows the classes up to the limit and refuses the next", () => {
    const one = [use({ classId: "a" })];
    expect(
      classAllowance({ limit: 2, ...period, uses: one, classId: "b" }),
    ).toEqual({ limit: 2, used: 1, left: 1, allowed: true });
    const two = [...one, use({ classId: "b" })];
    expect(
      classAllowance({ limit: 2, ...period, uses: two, classId: "c" }),
    ).toEqual({ limit: 2, used: 2, left: 0, allowed: false });
  });

  it("allows a class that already counts at the limit", () => {
    const uses = [use({ classId: "a" }), use({ classId: "b" })];
    expect(
      classAllowance({ limit: 2, ...period, uses, classId: "b" }).allowed,
    ).toBe(true);
  });

  it("opens again after a cancellation", () => {
    const uses = [
      use({ classId: "a" }),
      use({ classId: "b", bookingStatus: "cancelled" }),
    ];
    expect(
      classAllowance({ limit: 2, ...period, uses, classId: "c" }).allowed,
    ).toBe(true);
  });

  it("starts again in the next period", () => {
    const uses = [use({ classId: "a" }), use({ classId: "b" })];
    expect(
      classAllowance({
        limit: 2,
        from: "2027-01-01",
        until: "2027-02-01",
        uses,
        classId: "c",
      }),
    ).toEqual({ limit: 2, used: 0, left: 2, allowed: true });
  });

  it("shows zero left when the limit went down below the use", () => {
    const uses = [use({ classId: "a" }), use({ classId: "b" })];
    expect(classAllowance({ limit: 1, ...period, uses }).left).toBe(0);
  });
});

describe("blockingAllowance", () => {
  const full = { limit: 2, used: 2, left: 0, allowed: false };
  const room = { limit: 4, used: 2, left: 2, allowed: true };
  const unlimited = { limit: null, used: 9, left: null, allowed: true };

  it("lets a membership with room win", () => {
    expect(blockingAllowance([full, room])).toBeNull();
  });

  it("lets an unlimited membership win", () => {
    expect(blockingAllowance([full, unlimited])).toBeNull();
  });

  it("names the first full membership when every one is full", () => {
    expect(blockingAllowance([full, { ...full, limit: 3, used: 3 }])).toBe(
      full,
    );
  });

  it("blocks nothing with no memberships", () => {
    expect(blockingAllowance([])).toBeNull();
  });
});

describe("labels", () => {
  it("says how many classes were used", () => {
    expect(classesUsedText({ used: 8, limit: 8 })).toBe(
      "8 of 8 classes used this period.",
    );
  });

  it("names the limit per month or period", () => {
    expect(classLimitLabel(null)).toBe("No limit");
    expect(classLimitLabel(1)).toBe("1 class per month");
    expect(classLimitLabel(8, 4)).toBe("8 classes per period");
  });
});

describe("packClassesUsed", () => {
  const old = { id: "old", from: "2026-11-14", until: "2026-12-12", limit: 2 };
  const next = {
    id: "next",
    from: "2026-11-15",
    until: "2026-12-13",
    limit: 2,
  };

  it("counts a class against one pack only, the first bought with room", () => {
    const uses = [
      use({ classId: "a", day: "2026-11-16" }),
      use({ classId: "b", day: "2026-11-17" }),
      use({ classId: "c", day: "2026-11-18" }),
    ];
    expect(packClassesUsed([old, next], uses)).toEqual(
      new Map([
        ["old", 2],
        ["next", 1],
      ]),
    );
  });

  it("keeps a class no pack has room for on the first pack that holds it", () => {
    const uses = [
      use({ classId: "a", day: "2026-11-16" }),
      use({ classId: "b", day: "2026-11-17" }),
      use({ classId: "c", day: "2026-11-18" }),
    ];
    expect(packClassesUsed([old], uses)).toEqual(new Map([["old", 3]]));
  });

  it("skips cancelled bookings and days outside every pack", () => {
    const uses = [
      use({ classId: "a", day: "2026-11-16", bookingStatus: "cancelled" }),
      use({ classId: "b", day: "2026-12-12" }),
    ];
    expect(packClassesUsed([old, next], uses)).toEqual(
      new Map([
        ["old", 0],
        ["next", 1],
      ]),
    );
  });
});
