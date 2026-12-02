import { describe, expect, it } from "vitest";

import type { PeriodSchedule } from "../src/membership-period";
import type { UpfrontRule } from "../src/upfront";
import { graceDaysFor, payDeadline } from "../src/membership-month";
import {
  nextPeriod,
  paymentsPerYear,
  paysLabel,
  periodLastDay,
  periodOf,
  periodsFrom,
  periodsLabel,
  perPeriodLabel,
  withAnchorChange,
} from "../src/membership-period";
import { upfrontRuleLabel } from "../src/upfront";

const weeks = (
  startMonth: string,
  periodWeeks: number | null,
): PeriodSchedule => ({
  startMonth,
  endMonth: null,
  periodAnchor: null,
  periodAnchorFrom: null,
  periodWeeks,
});

describe("periods of N weeks (ADR 168)", () => {
  it("counts 28 days from an anchor on the 31st", () => {
    const s = weeks("2026-01-31", 4);
    expect(periodsFrom("2026-01-31", s, 4)).toEqual([
      "2026-01-31",
      "2026-02-28",
      "2026-03-28",
      "2026-04-25",
    ]);
    expect(periodOf("2026-03-01", s)).toBe("2026-02-28");
    expect(periodOf("2026-02-27", s)).toBe("2026-01-31");
    expect(periodLastDay("2026-02-28", s)).toBe("2026-03-27");
  });

  it("crosses a year end", () => {
    const s = weeks("2026-12-02", 4);
    expect(nextPeriod("2026-12-02", s)).toBe("2026-12-30");
    expect(nextPeriod("2026-12-30", s)).toBe("2027-01-27");
    expect(periodOf("2027-01-26", s)).toBe("2026-12-30");
  });

  it("steps one week at a time", () => {
    const s = weeks("2026-12-02", 1);
    expect(periodOf("2026-12-10", s)).toBe("2026-12-09");
    expect(nextPeriod("2026-12-09", s)).toBe("2026-12-16");
  });

  it("counts later periods from a changed payment date", () => {
    const s = weeks("2026-01-31", 4);
    const anchors = withAnchorChange(s, {
      from: "2026-02-28",
      anchor: "2026-03-10",
    });
    expect(anchors).not.toBeNull();
    const moved = { ...s, ...anchors };
    expect(periodOf("2026-02-15", moved)).toBe("2026-01-31");
    expect(periodOf("2026-03-05", moved)).toBe("2026-02-28");
    expect(nextPeriod("2026-02-28", moved)).toBe("2026-03-10");
    expect(nextPeriod("2026-03-10", moved)).toBe("2026-04-07");
    expect(periodOf("2026-04-08", moved)).toBe("2026-04-07");
  });

  it("keeps an earlier change when the date moves again", () => {
    const s = weeks("2026-01-31", 4);
    const first = {
      ...s,
      ...withAnchorChange(s, { from: "2026-02-28", anchor: "2026-03-10" }),
    };
    const second = {
      ...first,
      ...withAnchorChange(first, { from: "2026-04-07", anchor: "2026-04-20" }),
    };
    expect(nextPeriod("2026-02-28", second)).toBe("2026-03-10");
    expect(nextPeriod("2026-03-10", second)).toBe("2026-04-07");
    expect(nextPeriod("2026-04-07", second)).toBe("2026-04-20");
    expect(nextPeriod("2026-04-20", second)).toBe("2026-05-18");
  });

  it("keeps month periods when the length is null", () => {
    const s = weeks("2027-01-31", null);
    expect(nextPeriod("2027-01-31", s)).toBe("2027-02-28");
    expect(nextPeriod("2027-02-28", s)).toBe("2027-03-31");
    expect(periodOf("2027-03-15", s)).toBe("2027-02-28");
    const without: PeriodSchedule = {
      startMonth: "2027-01-31",
      endMonth: null,
      periodAnchor: null,
      periodAnchorFrom: null,
    };
    expect(periodsFrom("2027-01-31", without, 4)).toEqual(
      periodsFrom("2027-01-31", s, 4),
    );
  });
});

describe("week wording", () => {
  const tenOff: UpfrontRule = { fromMonths: 3, percent: 10, monthMinor: null };
  const fixed: UpfrontRule = { fromMonths: 6, percent: null, monthMinor: 5200 };

  it("names prices and counts with weeks", () => {
    expect(perPeriodLabel(null)).toBe("a month");
    expect(perPeriodLabel(4)).toBe("per 4 weeks");
    expect(perPeriodLabel(1)).toBe("a week");
    expect(periodsLabel(3, null)).toBe("3 months");
    expect(periodsLabel(1, null)).toBe("1 month");
    expect(periodsLabel(3, 4)).toBe("3 periods (12 weeks)");
    expect(periodsLabel(1, 1)).toBe("1 period (1 week)");
    expect(paysLabel("the 5th", null)).toBe("on the 5th of each month");
    expect(paysLabel("the 5th", 4)).toBe("every 4 weeks");
  });

  it("counts payments a year", () => {
    expect(paymentsPerYear(1)).toBe(52);
    expect(paymentsPerYear(3)).toBe(17);
    expect(paymentsPerYear(4)).toBe(13);
    expect(paymentsPerYear(8)).toBe(6);
  });

  it("writes the discount rule in periods", () => {
    expect(upfrontRuleLabel(tenOff, "EUR", 4)).toBe(
      "From 3 periods (12 weeks): 10% off",
    );
    expect(upfrontRuleLabel(fixed, "EUR", 4)).toMatch(
      /^From 6 periods \(24 weeks\): .*52.* per 4 weeks$/,
    );
    expect(upfrontRuleLabel(tenOff, "EUR")).toBe("From 3 months: 10% off");
  });
});

describe("grace days shorter than a period", () => {
  const deadline = (month: string, periodWeeks: number, graceDays: number) =>
    payDeadline({
      month,
      startMonth: "2026-12-02",
      joinedOn: "2026-12-02",
      periodWeeks,
      policy: { graceDays, timeZone: "UTC" },
    }).toISOString();

  it("ends a 1-week period's grace before the next period starts", () => {
    expect(deadline("2026-12-09", 1, 7)).toBe("2026-12-15T00:00:00.000Z");
  });

  it("caps 2-week periods at 13 days", () => {
    expect(deadline("2026-12-16", 2, 14)).toBe("2026-12-29T00:00:00.000Z");
    expect(deadline("2026-12-16", 2, 21)).toBe("2026-12-29T00:00:00.000Z");
    expect(deadline("2026-12-16", 2, 5)).toBe("2026-12-21T00:00:00.000Z");
  });

  it("leaves month periods alone", () => {
    expect(graceDaysFor(28, null)).toBe(28);
    expect(graceDaysFor(28, 4)).toBe(27);
    expect(graceDaysFor(7, 4)).toBe(7);
  });
});
