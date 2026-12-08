import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import type { Harness } from "./helpers";
import { harness, rejectionCode, uploadProof } from "./helpers";

const ACAD = "acad_joining_fee";
const OWNER = "u_jf_owner";
const MANAGER = "u_jf_manager";
const NEW_STUDENT = "u_jf_new";
const WAIVE_STUDENT = "u_jf_waive";
const RECORD_STUDENT = "u_jf_record";
const PACK_STUDENT = "u_jf_pack";
const CLAIM_CHANGE_STUDENT = "u_jf_claim_change";
const NOV = "2026-11-01";

describe("joining fee on a plan", () => {
  let h: Harness;
  let planId: string;
  let packPlanId: string;
  let bankId: string;
  let newAssignment: string;
  let waiveAssignment: string;
  let recordAssignment: string;

  const owner = () => h.as(OWNER, ACAD);
  const manager = () => h.as(MANAGER, ACAD);
  const newStudent = () => h.as(NEW_STUDENT, ACAD);
  const packStudent = () => h.as(PACK_STUDENT, ACAD);
  const claimChangeStudent = () => h.as(CLAIM_CHANGE_STUDENT, ACAD);

  beforeAll(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-03T12:00:00Z"));
    h = await harness([
      {
        id: ACAD,
        code: "700176",
        members: [
          { userId: OWNER, role: "owner", status: "active" },
          { userId: MANAGER, role: "manager", status: "active" },
          { userId: NEW_STUDENT, role: "student", status: "active" },
          { userId: WAIVE_STUDENT, role: "student", status: "active" },
          { userId: RECORD_STUDENT, role: "student", status: "active" },
          { userId: PACK_STUDENT, role: "student", status: "active" },
          { userId: CLAIM_CHANGE_STUDENT, role: "student", status: "active" },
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
        name: "Adults BJJ",
        entityIds: [ACAD],
        priceMinor: 6900,
        currency: "EUR",
        minPeriods: 2,
        joiningFeeMinor: 2000,
      })
    ).id;
    await owner().accessPlan.setPaymentLink({
      planId,
      paymentLinkUrl: "https://buy.stripe.com/test_joining",
    });
    packPlanId = (
      await owner().accessPlan.create({
        name: "10 classes",
        entityIds: [ACAD],
        priceMinor: 10000,
        currency: "EUR",
        pack: { classes: 10, weeks: 12 },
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
    newAssignment = (
      await owner().accessPlan.assign({
        userId: NEW_STUDENT,
        planId,
        startMonth: NOV,
      })
    ).id;
    waiveAssignment = (
      await owner().accessPlan.assign({
        userId: WAIVE_STUDENT,
        planId,
        startMonth: NOV,
      })
    ).id;
    recordAssignment = (
      await owner().accessPlan.assign({
        userId: RECORD_STUDENT,
        planId,
        startMonth: NOV,
      })
    ).id;
  });

  afterAll(async () => {
    await h.close();
    vi.useRealTimers();
  });

  it("lets only the owner set a joining fee and refuses it on class packs", async () => {
    expect(
      await rejectionCode(
        manager().accessPlan.setJoiningFee({ planId, joiningFeeMinor: 1500 }),
      ),
    ).toBe("FORBIDDEN");
    expect(
      await rejectionCode(
        owner().accessPlan.setJoiningFee({
          planId: packPlanId,
          joiningFeeMinor: 1500,
        }),
      ),
    ).toBe("BAD_REQUEST");

    const plans = await manager().accessPlan.list();
    expect(plans.find((p) => p.id === planId)?.joiningFeeMinor).toBe(2000);
  });

  it("shows the joining fee and hides card link on first payment for new students", async () => {
    const options = await newStudent().studentPlan.options();
    const offer = options.plans.find((p) => p.id === planId);
    expect(offer?.joiningFeeMinor).toBe(2000);
    expect(offer?.minPeriods).toBe(2);
    expect(offer?.cardLink).toBe(false);

    const mine = await newStudent().accessPlan.mine();
    const held = mine.memberships.find((m) => m.assignmentId === newAssignment);
    expect(held?.upfront?.joiningFeeMinor).toBe(2000);
    expect(held?.cardPaymentUrl).toBeNull();
  });

  it("bundles the joining fee into the first claim without inflating month prices", async () => {
    const proof = await uploadProof(h, NEW_STUDENT, ACAD);
    await newStudent().accessPlan.claimMonth({
      assignmentId: newAssignment,
      months: 2,
      priceMinor: 15800,
      currency: "EUR",
      methodId: bankId,
      proofFileId: proof,
    });

    const claims = await owner().accessPlan.claims();
    const claim = claims.find((c) => c.assignmentId === newAssignment);
    expect(claim?.confirm.totalMinor).toBe(15800);
    expect(claim?.confirm.joiningFeeMinor).toBe(2000);
    expect(claim?.purchase?.joiningFeeMinor).toBe(2000);

    const months = (
      await h.pg.query<{ price_minor: number }>(
        `SELECT price_minor FROM membership_month WHERE assignment_id = $1 ORDER BY month`,
        [newAssignment],
      )
    ).rows;
    expect(months.map((m) => m.price_minor)).toEqual([6900, 6900]);

    await manager().accessPlan.confirmClaim({
      assignmentId: newAssignment,
      month: NOV,
    });

    // Once confirmed, student no longer owes a joining fee on renewals or new plans
    const mineAfter = await newStudent().accessPlan.mine();
    const heldAfter = mineAfter.memberships.find(
      (m) => m.assignmentId === newAssignment,
    );
    expect(heldAfter?.upfront?.joiningFeeMinor).toBe(0);
    expect(heldAfter?.cardPaymentUrl).toContain("buy.stripe.com/test_joining");
  });

  it("lets only the owner waive the joining fee on recordPurchase", async () => {
    expect(
      await rejectionCode(
        manager().accessPlan.recordPurchase({
          assignmentId: waiveAssignment,
          months: 2,
          waiveJoiningFee: true,
        }),
      ),
    ).toBe("FORBIDDEN");

    await owner().accessPlan.recordPurchase({
      assignmentId: waiveAssignment,
      months: 2,
      waiveJoiningFee: true,
    });

    const purchases = (
      await h.pg.query<{
        total_minor: number;
        joining_fee_minor: number;
        joining_fee_waived: boolean;
      }>(
        `SELECT total_minor, joining_fee_minor, joining_fee_waived FROM membership_purchase WHERE assignment_id = $1 AND discarded_at IS NULL`,
        [waiveAssignment],
      )
    ).rows;
    expect(purchases).toEqual([
      { total_minor: 13800, joining_fee_minor: 0, joining_fee_waived: true },
    ]);
  });

  it("includes joining fee on recordPurchase by default", async () => {
    await owner().accessPlan.recordPurchase({
      assignmentId: recordAssignment,
      months: 2,
    });

    const purchases = (
      await h.pg.query<{ total_minor: number; joining_fee_minor: number }>(
        `SELECT total_minor, joining_fee_minor FROM membership_purchase WHERE assignment_id = $1 AND discarded_at IS NULL`,
        [recordAssignment],
      )
    ).rows;
    expect(purchases).toEqual([
      { total_minor: 15800, joining_fee_minor: 2000 },
    ]);
  });

  it("treats a prior confirmed class pack as an existing membership so no joining fee is charged", async () => {
    const packAssign = (
      await owner().accessPlan.assign({
        userId: PACK_STUDENT,
        planId: packPlanId,
        startsOn: "2026-11-03",
      })
    ).id;
    await owner().accessPlan.recordPurchase({
      assignmentId: packAssign,
      months: 1,
    });

    const options = await packStudent().studentPlan.options();
    const offer = options.plans.find((p) => p.id === planId);
    expect(offer?.joiningFeeMinor).toBeNull();
    expect(offer?.cardLink).toBe(true);
  });

  it("keeps the recorded joining fee on an existing claim when the plan fee changes before confirm", async () => {
    const assignId = (
      await owner().accessPlan.assign({
        userId: CLAIM_CHANGE_STUDENT,
        planId,
        startsOn: "2026-11-03",
      })
    ).id;
    const proof = await uploadProof(h, CLAIM_CHANGE_STUDENT, ACAD);
    await claimChangeStudent().accessPlan.claimMonth({
      assignmentId: assignId,
      months: 2,
      priceMinor: 15800,
      currency: "EUR",
      methodId: bankId,
      proofFileId: proof,
    });

    await owner().accessPlan.setJoiningFee({
      planId,
      joiningFeeMinor: 3500,
    });

    try {
      const claims = await owner().accessPlan.claims();
      const row = claims.find((c) => c.assignmentId === assignId);
      if (!row) throw new Error("Expected claim row");
      expect(row.confirm.joiningFeeMinor).toBe(2000);
      expect(row.confirm.totalMinor).toBe(15800);

      await owner().accessPlan.confirmClaim({
        assignmentId: assignId,
        month: row.month,
        expectedVersion: row.version,
        months: 3,
      });

      const purchases = (
        await h.pg.query<{ total_minor: number; joining_fee_minor: number }>(
          `SELECT total_minor, joining_fee_minor FROM membership_purchase WHERE assignment_id = $1 AND discarded_at IS NULL`,
          [assignId],
        )
      ).rows;
      expect(purchases).toEqual([
        { total_minor: 22700, joining_fee_minor: 2000 },
      ]);
    } finally {
      await owner().accessPlan.setJoiningFee({
        planId,
        joiningFeeMinor: 2000,
      });
    }
  });
});
