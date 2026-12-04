import { describe, expect, it } from "vitest";

import { lowestPeriods, minimumPeriodsLabel } from "../src/upfront";

describe("lowestPeriods", () => {
  it("asks for the plan minimum on the first payment", () => {
    expect(lowestPeriods(3, false)).toBe(3);
  });

  it("lets a renewal be one period", () => {
    expect(lowestPeriods(3, true)).toBe(1);
  });

  it("keeps a plan with minimum 1 at one period", () => {
    expect(lowestPeriods(1, false)).toBe(1);
    expect(lowestPeriods(1, true)).toBe(1);
  });
});

describe("minimumPeriodsLabel", () => {
  it("says nothing for a minimum of 1", () => {
    expect(minimumPeriodsLabel(1)).toBeNull();
    expect(minimumPeriodsLabel(1, 4)).toBeNull();
  });

  it("names months for a calendar academy", () => {
    expect(minimumPeriodsLabel(3)).toBe("Minimum 3 months");
  });

  it("names periods and weeks for a rolling academy", () => {
    expect(minimumPeriodsLabel(2, 4)).toBe("Minimum 2 periods (8 weeks)");
  });
});
