import { describe, expect, it } from "vitest";

import type { PaymentReminderCandidate } from "../src/payment-reminder";
import {
  buildPaymentReminderEmail,
  duePaymentReminder,
  isPaymentReminderHour,
  localHour,
} from "../src/payment-reminder";

const today = "2026-12-09";

const candidate = (
  over: Partial<PaymentReminderCandidate> = {},
): PaymentReminderCandidate => ({
  paid: false,
  claimed: false,
  paymentRequired: true,
  validUntil: null,
  deadlineOn: "2026-12-15",
  ...over,
});

describe("duePaymentReminder", () => {
  it("skips free plans and already-claimed payments", () => {
    expect(
      duePaymentReminder(
        candidate({ paymentRequired: false, deadlineOn: today }),
        today,
      ),
    ).toBeNull();
    expect(
      duePaymentReminder(
        candidate({ claimed: true, deadlineOn: today }),
        today,
      ),
    ).toBeNull();
    expect(
      duePaymentReminder(
        candidate({ claimed: true, deadlineOn: "2026-12-12" }),
        today,
      ),
    ).toBeNull();
  });

  it("sends expires_soon 3 days before a paid period ends", () => {
    expect(
      duePaymentReminder(
        candidate({ paid: true, validUntil: "2026-12-12" }),
        today,
      ),
    ).toEqual({ kind: "expires_soon", targetDate: "2026-12-12" });
    expect(
      duePaymentReminder(
        candidate({ paid: true, validUntil: "2026-12-13" }),
        today,
      ),
    ).toBeNull();
    expect(
      duePaymentReminder(candidate({ paid: true, validUntil: today }), today),
    ).toBeNull();
  });

  it("sends expires_soon 3 days before an unpaid deadline", () => {
    expect(
      duePaymentReminder(candidate({ deadlineOn: "2026-12-12" }), today),
    ).toEqual({ kind: "expires_soon", targetDate: "2026-12-12" });
    expect(
      duePaymentReminder(candidate({ deadlineOn: "2026-12-11" }), today),
    ).toBeNull();
  });

  it("sends expired on the same local day the unpaid deadline ends", () => {
    expect(duePaymentReminder(candidate({ deadlineOn: today }), today)).toEqual(
      { kind: "expired", targetDate: today },
    );
    expect(
      duePaymentReminder(candidate({ deadlineOn: "2026-12-08" }), today),
    ).toBeNull();
  });
});

describe("isPaymentReminderHour", () => {
  it("matches 09:00–09:59 in the academy time zone", () => {
    // Europe/Lisbon is UTC+0 in December, Europe/Kyiv is UTC+2, America/New_York is UTC-5.
    expect(localHour(new Date("2026-12-09T09:15:00Z"), "Europe/Lisbon")).toBe(
      9,
    );
    expect(
      isPaymentReminderHour(new Date("2026-12-09T09:15:00Z"), "Europe/Lisbon"),
    ).toBe(true);
    expect(
      isPaymentReminderHour(new Date("2026-12-09T08:59:00Z"), "Europe/Lisbon"),
    ).toBe(false);
    expect(
      isPaymentReminderHour(new Date("2026-12-09T07:30:00Z"), "Europe/Kyiv"),
    ).toBe(true);
    expect(
      isPaymentReminderHour(
        new Date("2026-12-09T14:05:00Z"),
        "America/New_York",
      ),
    ).toBe(true);
  });

  it("handles summer DST offsets", () => {
    // Europe/Lisbon is UTC+1 in July.
    expect(
      isPaymentReminderHour(new Date("2026-07-09T08:05:00Z"), "Europe/Lisbon"),
    ).toBe(true);
    expect(
      isPaymentReminderHour(new Date("2026-07-09T09:05:00Z"), "Europe/Lisbon"),
    ).toBe(false);
  });
});

describe("buildPaymentReminderEmail", () => {
  it("builds expires_soon copy with formatted date, amount, and CTA", () => {
    const draft = buildPaymentReminderEmail({
      kind: "expires_soon",
      academyName: "Pilot BJJ",
      planName: "Unlimited",
      targetDate: "2026-12-12",
      amount: { priceMinor: 8000, currency: "EUR" },
      payUrl: "https://app.matops.test/entities/e1/payments",
    });
    expect(draft.subject).toBe("Your Pilot BJJ membership expires soon");
    expect(draft.heading).toContain("12 Dec 2026");
    expect(draft.paragraphs[0]).toContain("Unlimited");
    expect(draft.paragraphs[0]).toContain("80");
    expect(draft.cta).toEqual({
      label: "View membership",
      url: "https://app.matops.test/entities/e1/payments",
    });
  });

  it("builds expired copy for the day it ends", () => {
    const draft = buildPaymentReminderEmail({
      kind: "expired",
      academyName: "Pilot BJJ",
      planName: "Unlimited",
      targetDate: "2026-12-09",
      amount: null,
    });
    expect(draft.subject).toBe("Your Pilot BJJ membership ends today");
    expect(draft.heading).toBe("Membership payment due today");
    expect(draft.paragraphs[0]).toContain("9 Dec 2026");
    expect(draft.cta).toBeUndefined();
  });
});
