import { describe, expect, it } from "vitest";

import type { ApplicableAssignment } from "../src/membership-access";
import { packEndedReason, packEndsOn, packLabel } from "../src/class-pack";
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

  it("names the last valid day when the pack has ended", () => {
    expect(packEndedReason("2027-02-26")).toBe(
      "Your class pack is valid until 25 Feb 2027. Choose a new plan to book classes after that.",
    );
  });
});
