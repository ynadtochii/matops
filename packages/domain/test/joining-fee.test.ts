import { describe, expect, it } from "vitest";

import {
  joiningFeeDue,
  joiningFeeLabel,
  paymentBreakdown,
} from "../src/upfront";

describe("joiningFeeDue", () => {
  it("charges the plan fee when the student has no prior confirmed membership", () => {
    expect(joiningFeeDue(2000, false)).toBe(2000);
  });

  it("charges nothing when the student already had a confirmed membership", () => {
    expect(joiningFeeDue(2000, true)).toBe(0);
  });

  it("charges nothing when waived or unset", () => {
    expect(joiningFeeDue(2000, false, true)).toBe(0);
    expect(joiningFeeDue(null, false)).toBe(0);
    expect(joiningFeeDue(0, false)).toBe(0);
  });
});

describe("paymentBreakdown", () => {
  it("adds the joining fee on top of minimum periods", () => {
    expect(paymentBreakdown(6900, null, 2, 2000)).toEqual({
      months: 2,
      fullMinor: 13800,
      periodsTotalMinor: 13800,
      savingMinor: 0,
      joiningFeeMinor: 2000,
      totalMinor: 15800,
    });
  });

  it("applies pay-ahead discounts to periods only, never to the joining fee", () => {
    const rule = { fromMonths: 3, percent: 10, monthMinor: null };
    expect(paymentBreakdown(5000, rule, 3, 2000)).toEqual({
      months: 3,
      fullMinor: 15000,
      periodsTotalMinor: 13500,
      savingMinor: 1500,
      joiningFeeMinor: 2000,
      totalMinor: 15500,
    });
  });
});

describe("joiningFeeLabel", () => {
  it("formats a positive fee and returns null when empty", () => {
    expect(joiningFeeLabel(2000, "EUR")).toContain("one-time joining fee");
    expect(joiningFeeLabel(null, "EUR")).toBeNull();
    expect(joiningFeeLabel(0, "EUR")).toBeNull();
  });
});
