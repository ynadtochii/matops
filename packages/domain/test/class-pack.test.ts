import { describe, expect, it } from "vitest";

import type { ApplicableAssignment } from "../src/membership-access";
import { classAllowance } from "../src/class-limit";
import {
  packClassesLeftText,
  packEndedReason,
  packEndsOn,
  packLabel,
} from "../src/class-pack";
import { membershipAccess } from "../src/membership-access";
import {
  currentPeriod,
  periodBoundary,
  periodLastDay,
  runningOn,
} from "../src/membership-period";
import { recordStart } from "../src/upfront";

const pack = {
  id: "pack-1",
  startMonth: "2026-12-04",
  endMonth: packEndsOn("2026-12-04", 12),
  periodAnchor: null,
  periodAnchorFrom: null,
  periodWeeks: 12,
};

function verdictOn(day: string, paymentStatus: "unpaid" | "confirmed") {
  const assignments: ApplicableAssignment[] = runningOn(day, [pack]).map(
    (a) => ({
      id: a.id,
      status: "active",
      entityIds: ["gym"],
      paid: paymentStatus === "confirmed",
      paymentStatus,
      paymentRequired: true,
      deadline: new Date("2026-12-04T00:00:00Z"),
    }),
  );
  return membershipAccess({
    entityId: "gym",
    membership: { status: "active" },
    assignments,
    at: new Date(`${day}T12:00:00Z`),
  });
}

describe("class pack schedule", () => {
  it("ends W weeks after the day it starts", () => {
    expect(packEndsOn("2026-12-04", 12)).toBe("2027-02-26");
    expect(packEndsOn("2026-12-31", 1)).toBe("2027-01-07");
  });

  it("is one period from its start to its end", () => {
    expect(currentPeriod("2026-12-04", pack)).toBe("2026-12-04");
    expect(currentPeriod("2027-02-25", pack)).toBe("2026-12-04");
    expect(periodBoundary("2026-12-04", pack)).toBe("2027-02-26");
    expect(periodLastDay("2026-12-04", pack)).toBe("2027-02-25");
  });

  it("does not run before its start or from its end day", () => {
    expect(currentPeriod("2026-12-03", pack)).toBeNull();
    expect(currentPeriod("2027-02-26", pack)).toBeNull();
  });
});

describe("class pack verdict", () => {
  it("admits a paid pack on every day until its last day", () => {
    expect(verdictOn("2026-12-04", "confirmed")).toBe("ok");
    expect(verdictOn("2027-02-25", "confirmed")).toBe("ok");
  });

  it("stops admitting on its end day, paid or not", () => {
    expect(verdictOn("2027-02-26", "confirmed")).toBe("not-covered");
  });

  it("does not admit an unpaid pack after its deadline", () => {
    expect(verdictOn("2026-12-10", "unpaid")).toBe("expired");
  });
});

describe("recording a pack payment", () => {
  const base = {
    today: "2026-12-10",
    mode: "rolling" as const,
    schedule: pack,
    status: "active" as const,
    anyConfirmed: false,
    declined: false,
    pack: true,
  };

  it("starts the pack on the paid on day", () => {
    expect(
      recordStart({ ...base, paidOn: "2026-12-08", taken: new Set() }),
    ).toEqual({ problem: null, first: "2026-12-08", move: "start" });
    expect(
      recordStart({ ...base, paidOn: "2026-12-01", taken: new Set() }),
    ).toEqual({ problem: null, first: "2026-12-01", move: "start" });
  });

  it("keeps the start when paid on the start day", () => {
    expect(
      recordStart({ ...base, paidOn: "2026-12-04", taken: new Set() }),
    ).toEqual({ problem: null, first: "2026-12-04", move: "none" });
  });

  it("refuses a pack that is already paid or claimed", () => {
    expect(
      recordStart({
        ...base,
        paidOn: "2026-12-08",
        taken: new Set(["2026-12-04"]),
      }),
    ).toEqual({ problem: "pack_paid" });
  });

  it("refuses a pack with a declined payment", () => {
    expect(
      recordStart({
        ...base,
        paidOn: "2026-12-08",
        taken: new Set(),
        declined: true,
      }),
    ).toEqual({ problem: "payment_declined" });
  });
});

describe("pack wording", () => {
  it("names the classes and the weeks", () => {
    expect(packLabel(10, 12)).toBe("10 classes, valid 12 weeks");
    expect(packLabel(1, 1)).toBe("1 class, valid 1 week");
  });

  it("says the pack has ended once its end day has come", () => {
    expect(packEndedReason("2027-02-26", "2027-02-26")).toBe(
      "Your pack has ended. It was valid until 25 Feb 2027. Choose a new plan to book classes.",
    );
  });

  it("names the last valid day for a class after a running pack", () => {
    expect(packEndedReason("2027-02-26", "2027-02-01")).toBe(
      "Your class pack is valid until 25 Feb 2027. Choose a new plan to book classes after that.",
    );
  });

  it("says how many classes are left", () => {
    expect(packClassesLeftText({ used: 4, limit: 10 })).toBe(
      "6 of 10 classes left",
    );
    expect(packClassesLeftText({ used: 0, limit: 1 })).toBe(
      "1 of 1 class left",
    );
    expect(packClassesLeftText({ used: 3, limit: 2 })).toBe(
      "0 of 2 classes left",
    );
  });
});

describe("pack class count", () => {
  const pack = {
    limit: 2,
    from: "2026-11-12",
    until: packEndsOn("2026-11-12", 4),
  };
  const use = (classId: string, day: string, over = {}) => ({
    classId,
    day,
    bookingStatus: "booked" as const,
    attendanceStatus: "unmarked" as const,
    classCancelled: false,
    ...over,
  });

  it("uses one class for each class booked or attended inside the pack", () => {
    const uses = [
      use("a", "2026-11-12"),
      use("b", "2026-12-09", {
        bookingStatus: "none",
        attendanceStatus: "present",
      }),
    ];
    expect(classAllowance({ ...pack, uses, classId: "c" })).toEqual({
      limit: 2,
      used: 2,
      left: 0,
      allowed: false,
    });
  });

  it("gives a class back when the booking or the class is cancelled", () => {
    const uses = [
      use("a", "2026-11-20", { bookingStatus: "cancelled" }),
      use("b", "2026-11-21", { classCancelled: true }),
      use("c", "2026-11-22"),
    ];
    expect(classAllowance({ ...pack, uses, classId: "d" }).left).toBe(1);
  });

  it("does not count classes before the paid day or from the end day", () => {
    const uses = [use("a", "2026-11-11"), use("b", "2026-12-10")];
    expect(classAllowance({ ...pack, uses, classId: "c" }).used).toBe(0);
  });

  it("counts a class once and lets a counted class through", () => {
    const uses = [
      use("a", "2026-11-20", { attendanceStatus: "present" }),
      use("a", "2026-11-20"),
      use("b", "2026-11-21"),
    ];
    const full = classAllowance({ ...pack, uses, classId: "a" });
    expect([full.used, full.allowed]).toEqual([2, true]);
  });
});
