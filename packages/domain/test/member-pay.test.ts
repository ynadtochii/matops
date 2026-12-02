import { describe, expect, it } from "vitest";

import type { MemberPay } from "../src/member-pay";
import { payMatches, paySummary } from "../src/member-pay";
import { formatMoney } from "../src/payments";

const now = new Date("2026-09-15T12:00:00Z");
const inAWeek = "2026-09-22";

const pay = (over: Partial<MemberPay> = {}): MemberPay => ({
  paid: false,
  claimed: false,
  paymentRequired: true,
  validUntil: null,
  deadline: new Date("2026-09-30T00:00:00Z"),
  amount: { priceMinor: 8000, currency: "EUR" },
  ...over,
});

describe("payMatches", () => {
  it("matches everyone on all", () => {
    expect(payMatches(null, "all", now, inAWeek)).toBe(true);
    expect(payMatches(pay(), "all", now, inAWeek)).toBe(true);
  });

  it("matches only people with no membership on none", () => {
    expect(payMatches(null, "none", now, inAWeek)).toBe(true);
    expect(payMatches(pay(), "none", now, inAWeek)).toBe(false);
  });

  it("matches unpaid, not claimed periods on unpaid", () => {
    expect(payMatches(pay(), "unpaid", now, inAWeek)).toBe(true);
    expect(payMatches(pay({ claimed: true }), "unpaid", now, inAWeek)).toBe(
      false,
    );
    expect(payMatches(pay({ paid: true }), "unpaid", now, inAWeek)).toBe(false);
    expect(
      payMatches(pay({ paymentRequired: false }), "unpaid", now, inAWeek),
    ).toBe(false);
    expect(payMatches(null, "unpaid", now, inAWeek)).toBe(false);
  });

  it("matches claimed periods on check", () => {
    expect(payMatches(pay({ claimed: true }), "check", now, inAWeek)).toBe(
      true,
    );
    expect(payMatches(pay(), "check", now, inAWeek)).toBe(false);
  });

  it("matches a paid period ending within a week on due", () => {
    expect(
      payMatches(
        pay({ paid: true, validUntil: "2026-09-20" }),
        "due",
        now,
        inAWeek,
      ),
    ).toBe(true);
    expect(
      payMatches(
        pay({ paid: true, validUntil: "2026-10-14" }),
        "due",
        now,
        inAWeek,
      ),
    ).toBe(false);
  });

  it("matches an unpaid period with a deadline in the next week on due", () => {
    expect(
      payMatches(
        pay({ deadline: new Date("2026-09-18T00:00:00Z") }),
        "due",
        now,
        inAWeek,
      ),
    ).toBe(true);
    expect(payMatches(pay(), "due", now, inAWeek)).toBe(false);
    expect(
      payMatches(
        pay({ deadline: new Date("2026-09-10T00:00:00Z") }),
        "due",
        now,
        inAWeek,
      ),
    ).toBe(false);
  });
});

describe("paySummary", () => {
  it("counts paid, unpaid, to check and no membership, and totals paid prices", () => {
    expect(
      paySummary([
        pay({ paid: true }),
        pay({ paid: true }),
        pay(),
        pay({ claimed: true }),
        pay({ paymentRequired: false }),
        null,
      ]),
    ).toBe(
      `2 paid now · 1 unpaid · 1 to check · 1 with no membership · ${formatMoney(16000, "EUR")} paid for current periods`,
    );
  });
});
