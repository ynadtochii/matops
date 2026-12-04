import { describe, expect, it } from "vitest";

import type { ApplicableAssignment, KeepUntil } from "../src/membership-access";
import {
  accessAdmits,
  accessReason,
  coveringAssignments,
  membershipAccess,
  membershipEnded,
} from "../src/membership-access";

const MAT = "e_mat";
const GYM = "e_gym";
const NOW = new Date("2026-09-03T10:00:00Z");
const LATER = new Date("2026-09-20T10:00:00Z");
const DEADLINE = new Date("2026-09-08T00:00:00Z");

const holding = (
  over: Partial<ApplicableAssignment> & { id: string },
): ApplicableAssignment => ({
  status: "active",
  entityIds: [MAT],
  paid: false,
  deadline: DEADLINE,
  ...over,
});

const ask = (over: Partial<Parameters<typeof membershipAccess>[0]> = {}) =>
  membershipAccess({
    entityId: MAT,
    membership: { status: "active" },
    assignments: [holding({ id: "a1" })],
    at: NOW,
    ...over,
  });

describe("membershipAccess", () => {
  it("lets an approved, covered member in while the month is still open", () => {
    expect(ask()).toBe("ok");
  });

  it("lets a paid member in whatever the clock says", () => {
    expect(
      ask({ assignments: [holding({ id: "a1", paid: true })], at: LATER }),
    ).toBe("ok");
  });

  it("calls it expired once the deadline has passed", () => {
    expect(ask({ at: LATER })).toBe("expired");
  });

  it("keeps a branch suspension above everything else", () => {
    // Paid, covered, well inside the month, and still refused: the mat said no.
    expect(
      ask({
        membership: { status: "suspended" },
        assignments: [holding({ id: "a1", paid: true })],
      }),
    ).toBe("suspended");
  });

  it("treats archived and removed as the branch saying no too", () => {
    for (const status of ["archived", "removed"]) {
      expect([status, ask({ membership: { status } })]).toEqual([
        status,
        "suspended",
      ]);
    }
  });

  it("says pending approval before it says anything about money", () => {
    expect(ask({ membership: { status: "pending" }, at: LATER })).toBe(
      "pending-approval",
    );
  });

  it("says not covered when nothing of theirs names this branch", () => {
    expect(ask({ entityId: GYM })).toBe("not-covered");
    expect(ask({ assignments: [] })).toBe("not-covered");
  });

  it("ignores a suspended or cancelled membership entirely", () => {
    for (const status of ["suspended", "cancelled"] as const) {
      expect([
        status,
        ask({ assignments: [holding({ id: "a1", status, paid: true })] }),
      ]).toEqual([status, "not-covered"]);
    }
  });

  it("combines two memberships, so a second valid one keeps access", () => {
    const verdict = ask({
      at: LATER,
      assignments: [
        holding({ id: "expired-one" }),
        holding({ id: "good-one", paid: true }),
      ],
    });
    expect(verdict).toBe("ok");
  });

  it("does not let an expired third membership take access away", () => {
    const verdict = ask({
      at: LATER,
      assignments: [
        holding({ id: "good-one", paid: true, entityIds: [MAT, GYM] }),
        holding({ id: "dead-one", entityIds: [MAT] }),
      ],
    });
    expect(verdict).toBe("ok");
  });

  it("separates a month that ran out from a branch never covered", () => {
    expect(ask({ at: LATER })).toBe("expired");
    expect(ask({ at: LATER, entityId: GYM })).toBe("not-covered");
  });

  it("lets an owner with no membership row through on coverage alone", () => {
    expect(ask({ membership: null })).toBe("ok");
  });

  it("treats the deadline as the first moment too late", () => {
    expect(ask({ at: new Date(DEADLINE.getTime() - 1) })).toBe("ok");
    expect(ask({ at: DEADLINE })).toBe("expired");
  });
});

describe("cash waiting for staff", () => {
  const cash = (over: Partial<ApplicableAssignment> = {}) =>
    holding({
      id: "a1",
      paymentStatus: "reported",
      awaitingStaff: true,
      deadline: NOW,
      ...over,
    });

  it("does not admit until staff confirm", () => {
    expect(ask({ assignments: [cash()] })).toBe("awaiting-staff");
    expect(accessAdmits("awaiting-staff")).toBe(false);
    expect(ask({ assignments: [cash({ paymentStatus: "confirmed" })] })).toBe(
      "ok",
    );
  });

  it("still admits inside the grace days of a renewal", () => {
    expect(ask({ assignments: [cash({ deadline: LATER })] })).toBe("ok");
  });

  it("keeps a reported transfer provisional", () => {
    expect(ask({ assignments: [cash({ awaitingStaff: false })] })).toBe(
      "provisional",
    );
  });
});

describe("coveringAssignments", () => {
  it("keeps only the active ones naming this branch", () => {
    const found = coveringAssignments({
      entityId: MAT,
      assignments: [
        holding({ id: "a1" }),
        holding({ id: "a2", status: "cancelled" }),
        holding({ id: "a3", entityIds: [GYM] }),
      ],
    });
    expect(found.map((a) => a.id)).toEqual(["a1"]);
  });
});

describe("accessAdmits and accessReason", () => {
  it("admits only ok", () => {
    expect(accessAdmits("ok")).toBe(true);
    for (const v of [
      "expired",
      "not-covered",
      "pending-approval",
      "suspended",
    ] as const) {
      expect([v, accessAdmits(v)]).toEqual([v, false]);
    }
  });

  it("says nothing for ok and something useful for the rest", () => {
    expect(accessReason("ok", "The Gym")).toBe("");
    for (const v of [
      "expired",
      "not-covered",
      "pending-approval",
      "suspended",
    ] as const) {
      expect(accessReason(v, "The Gym").length).toBeGreaterThan(10);
    }
  });

  it("names the branch where the branch is the problem", () => {
    expect(accessReason("not-covered", "The Gym")).toContain("The Gym");
    expect(accessReason("suspended", "The Gym")).toContain("The Gym");
  });
});

describe("free membership months", () => {
  it("admits an approved active free membership after the pay deadline", () => {
    expect(
      ask({
        at: LATER,
        assignments: [holding({ id: "free", paymentRequired: false })],
      }),
    ).toBe("ok");
  });

  it("does not override branch or assignment restrictions", () => {
    const assignments = [holding({ id: "free", paymentRequired: false })];
    expect(
      ask({ at: LATER, membership: { status: "pending" }, assignments }),
    ).toBe("pending-approval");
    expect(
      ask({ at: LATER, membership: { status: "suspended" }, assignments }),
    ).toBe("suspended");
    expect(
      ask({
        at: LATER,
        assignments: [
          holding({ id: "free", status: "suspended", paymentRequired: false }),
        ],
      }),
    ).toBe("not-covered");
  });
});

describe("membershipEnded", () => {
  it("ends a pack with no classes left", () => {
    expect(membershipEnded({ pack: { used: 2, limit: 2 }, keep: null })).toBe(
      true,
    );
    expect(membershipEnded({ pack: { used: 3, limit: 2 }, keep: null })).toBe(
      true,
    );
  });

  it("keeps a pack with classes left and any period membership", () => {
    expect(membershipEnded({ pack: { used: 1, limit: 2 }, keep: null })).toBe(
      false,
    );
    expect(membershipEnded({ pack: null, keep: null })).toBe(false);
  });

  const keep = (over: Partial<KeepUntil> = {}): KeepUntil => ({
    until: "2027-02-28",
    startsOn: "2026-11-03",
    day: "2027-03-01",
    periodPaid: false,
    ...over,
  });

  it("ends a membership after its plan's keep-until date when today is unpaid", () => {
    expect(membershipEnded({ pack: null, keep: keep() })).toBe(true);
  });

  it("keeps it on the last day, while today is paid, or with no date", () => {
    expect(
      membershipEnded({ pack: null, keep: keep({ day: "2027-02-28" }) }),
    ).toBe(false);
    expect(
      membershipEnded({ pack: null, keep: keep({ periodPaid: true }) }),
    ).toBe(false);
    expect(membershipEnded({ pack: null, keep: keep({ until: null }) })).toBe(
      false,
    );
  });

  it("does not end a membership that started after the date", () => {
    expect(
      membershipEnded({
        pack: null,
        keep: keep({ startsOn: "2027-03-01", day: "2027-04-01" }),
      }),
    ).toBe(false);
  });

  it("stops an ended membership from covering the branch", () => {
    const paidPack = holding({ id: "pack", paid: true, ended: true });
    expect(ask({ assignments: [paidPack] })).toBe("not-covered");
    expect(
      ask({
        assignments: [paidPack, holding({ id: "period", paid: true })],
      }),
    ).toBe("ok");
    expect(
      coveringAssignments({ entityId: MAT, assignments: [paidPack] }),
    ).toEqual([]);
  });
});
