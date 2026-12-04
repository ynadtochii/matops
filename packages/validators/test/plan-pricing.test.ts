import { describe, expect, it } from "vitest";

import {
  CreateAccessPlanSchema,
  SetAccessPlanPriceSchema,
  SetPlanClassLimitSchema,
  SetPlanMinPeriodsSchema,
  SetPlanSaleDatesSchema,
} from "../src/access-plan";

const base = { name: "BJJ + Gym", entityIds: [] };

describe("CreateAccessPlanSchema pricing", () => {
  it("accepts a plan with no price, which is how setup starts", () => {
    const parsed = CreateAccessPlanSchema.safeParse(base);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.priceMinor).toBeUndefined();
      expect(parsed.data.currency).toBeUndefined();
    }
  });

  it("accepts a price with its currency, upper-cased", () => {
    const parsed = CreateAccessPlanSchema.safeParse({
      ...base,
      priceMinor: 5000,
      currency: "eur",
    });
    expect(parsed.success && parsed.data.currency).toBe("EUR");
  });

  it("refuses an amount with no currency, which means nothing", () => {
    expect(
      CreateAccessPlanSchema.safeParse({ ...base, priceMinor: 5000 }).success,
    ).toBe(false);
  });

  it("refuses a currency with no amount", () => {
    expect(
      CreateAccessPlanSchema.safeParse({ ...base, currency: "EUR" }).success,
    ).toBe(false);
  });

  it("refuses a negative price and a fractional minor unit", () => {
    for (const priceMinor of [-1, 12.5]) {
      expect([
        priceMinor,
        CreateAccessPlanSchema.safeParse({
          ...base,
          priceMinor,
          currency: "EUR",
        }).success,
      ]).toEqual([priceMinor, false]);
    }
  });

  it("refuses a currency that is not three letters", () => {
    for (const currency of ["EU", "EURO", "12€"]) {
      expect([
        currency,
        CreateAccessPlanSchema.safeParse({ ...base, priceMinor: 1, currency })
          .success,
      ]).toEqual([currency, false]);
    }
  });
});

describe("SetAccessPlanPriceSchema", () => {
  const id = "11111111-1111-4111-8111-000000000001";

  it("takes a plan, an amount, a currency and the month it starts", () => {
    const parsed = SetAccessPlanPriceSchema.safeParse({
      id,
      priceMinor: 6000,
      currency: "gbp",
      effectiveMonth: "2026-10-01",
    });
    expect(parsed.success && parsed.data).toMatchObject({
      priceMinor: 6000,
      currency: "GBP",
      effectiveMonth: "2026-10-01",
    });
  });

  it("refuses a month addressed by any day but its first", () => {
    expect(
      SetAccessPlanPriceSchema.safeParse({
        id,
        priceMinor: 6000,
        currency: "EUR",
        effectiveMonth: "2026-10-15",
      }).success,
    ).toBe(false);
  });

  it("requires the price and the currency, unlike creation", () => {
    expect(
      SetAccessPlanPriceSchema.safeParse({ id, effectiveMonth: "2026-10-01" })
        .success,
    ).toBe(false);
  });
});

describe("minimum periods", () => {
  const planId = "4b0e6c1e-8d63-4b8a-9a3a-1f2d3c4b5a69";

  it("accepts 1 to 12 whole periods", () => {
    for (const minPeriods of [1, 2, 12]) {
      expect(
        SetPlanMinPeriodsSchema.safeParse({ planId, minPeriods }).success,
      ).toBe(true);
    }
  });

  it("refuses 0, 13 and a fraction", () => {
    for (const minPeriods of [0, 13, 1.5]) {
      expect(
        SetPlanMinPeriodsSchema.safeParse({ planId, minPeriods }).success,
      ).toBe(false);
    }
  });

  it("leaves the minimum out of a new plan unless given", () => {
    const parsed = CreateAccessPlanSchema.safeParse(base);
    expect(parsed.success && parsed.data.minPeriods).toBeUndefined();
    expect(
      CreateAccessPlanSchema.safeParse({ ...base, minPeriods: 3 }).success,
    ).toBe(true);
  });
});

describe("classes per period", () => {
  const planId = "4b0e6c1e-8d63-4b8a-9a3a-1f2d3c4b5a69";

  it("accepts a whole number from 1, or null for no limit", () => {
    for (const classesPerPeriod of [1, 8, 999, null]) {
      expect(
        SetPlanClassLimitSchema.safeParse({ planId, classesPerPeriod }).success,
      ).toBe(true);
    }
  });

  it("refuses 0, a fraction and too many", () => {
    for (const classesPerPeriod of [0, 2.5, 1000]) {
      expect(
        SetPlanClassLimitSchema.safeParse({ planId, classesPerPeriod }).success,
      ).toBe(false);
    }
  });
});

describe("SetPlanSaleDatesSchema", () => {
  const planId = "00000000-0000-4000-8000-000000000001";
  const valid = (onSaleFrom: string | null, onSaleUntil: string | null) =>
    SetPlanSaleDatesSchema.safeParse({ planId, onSaleFrom, onSaleUntil })
      .success;

  it("accepts either date, both, the same day or none", () => {
    expect(valid(null, null)).toBe(true);
    expect(valid("2027-01-01", null)).toBe(true);
    expect(valid(null, "2027-03-31")).toBe(true);
    expect(valid("2027-01-01", "2027-03-31")).toBe(true);
    expect(valid("2027-01-01", "2027-01-01")).toBe(true);
  });

  it("refuses a start after the end and a date that is not a day", () => {
    expect(valid("2027-04-01", "2027-03-31")).toBe(false);
    expect(valid("2027-02-30", null)).toBe(false);
    expect(valid("1 Jan 2027", null)).toBe(false);
  });
});

describe("class pack", () => {
  const plan = {
    name: "Ten classes",
    priceMinor: 6000,
    currency: "EUR",
  };

  it("accepts 1 to 999 classes over 1 to 52 weeks", () => {
    for (const pack of [
      { classes: 1, weeks: 1 },
      { classes: 999, weeks: 52 },
    ]) {
      expect(CreateAccessPlanSchema.safeParse({ ...plan, pack }).success).toBe(
        true,
      );
    }
  });

  it("refuses 0 classes, 53 weeks, a discount and a minimum", () => {
    for (const extra of [
      { pack: { classes: 0, weeks: 4 } },
      { pack: { classes: 10, weeks: 53 } },
      {
        pack: { classes: 10, weeks: 4 },
        discount: { fromMonths: 2, percent: 10, monthMinor: null },
      },
      { pack: { classes: 10, weeks: 4 }, minPeriods: 2 },
    ]) {
      expect(
        CreateAccessPlanSchema.safeParse({ ...plan, ...extra }).success,
      ).toBe(false);
    }
  });
});
