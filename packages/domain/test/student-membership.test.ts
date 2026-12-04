import { describe, expect, it } from "vitest";

import type { BannerMembership, PlanOffer } from "../src/student-membership";
import {
  canSwapChosenPlan,
  cashPaidOnEarliest,
  cashPaidOnProblem,
  choosablePlans,
  keepUntilBookingReason,
  keepUntilDateProblem,
  keepUntilNotice,
  membershipBanner,
  membershipBannerText,
  periodPayable,
  saleDatesLabel,
  saleState,
} from "../src/student-membership";

const MAT = "e_mat";
const NOW = new Date("2026-11-03T10:00:00Z");
const LATER = new Date("2026-11-08T00:00:00Z");
const TODAY = "2026-11-03";

const offer = (over: Partial<PlanOffer> & { id: string }): PlanOffer => ({
  archived: false,
  staffOnly: false,
  entityIds: [MAT],
  amount: { priceMinor: 5000, currency: "EUR" },
  cardLink: true,
  waysToPay: 1,
  onSaleFrom: null,
  onSaleUntil: null,
  ...over,
});

describe("choosablePlans", () => {
  it("offers priced, open plans for this academy, cheapest first", () => {
    const plans = [
      offer({ id: "unlimited", amount: { priceMinor: 6500, currency: "EUR" } }),
      offer({ id: "eight" }),
      offer({ id: "family", staffOnly: true }),
      offer({ id: "old", archived: true }),
      offer({ id: "elsewhere", entityIds: ["e_gym"] }),
      offer({ id: "unpriced", amount: null }),
      offer({ id: "free", amount: { priceMinor: 0, currency: "EUR" } }),
    ];
    expect(
      choosablePlans(plans, { entityId: MAT, today: TODAY }).map((p) => p.id),
    ).toEqual(["eight", "unlimited"]);
  });

  it("needs a card link or a way to pay that is on for the plan", () => {
    const plans = [
      offer({ id: "card", waysToPay: 0 }),
      offer({ id: "cash", cardLink: false, waysToPay: 1 }),
      offer({ id: "none", cardLink: false, waysToPay: 0 }),
    ];
    expect(
      choosablePlans(plans, { entityId: MAT, today: TODAY })
        .map((p) => p.id)
        .sort(),
    ).toEqual(["card", "cash"]);
  });

  it("offers a plan only on the days it is on sale, last day included", () => {
    const plans = [
      offer({ id: "starts-tomorrow", onSaleFrom: "2026-11-04" }),
      offer({ id: "starts-today", onSaleFrom: TODAY }),
      offer({ id: "ends-today", onSaleUntil: TODAY }),
      offer({ id: "ended", onSaleUntil: "2026-11-02" }),
      offer({
        id: "window",
        onSaleFrom: "2026-11-01",
        onSaleUntil: "2026-11-30",
      }),
    ];
    const ids = (today: string) =>
      choosablePlans(plans, { entityId: MAT, today })
        .map((p) => p.id)
        .sort();
    expect(ids(TODAY)).toEqual(["ends-today", "starts-today", "window"]);
    expect(ids("2026-11-04")).toEqual([
      "starts-today",
      "starts-tomorrow",
      "window",
    ]);
  });
});

describe("saleState", () => {
  it("is on sale with no dates", () => {
    expect(saleState({ onSaleFrom: null, onSaleUntil: null }, TODAY)).toBe(
      "on",
    );
  });

  it("is upcoming before the first day and ended after the last day", () => {
    const sale = { onSaleFrom: "2026-11-04", onSaleUntil: "2026-11-10" };
    expect(saleState(sale, TODAY)).toBe("upcoming");
    expect(saleState(sale, "2026-11-04")).toBe("on");
    expect(saleState(sale, "2026-11-10")).toBe("on");
    expect(saleState(sale, "2026-11-11")).toBe("ended");
  });
});

describe("periodPayable", () => {
  const plan = {
    onSaleFrom: null,
    onSaleUntil: "2027-01-31",
    membersKeepUntil: "2027-02-28",
  };
  const member = { startsOn: "2026-11-03" };

  it("pays any period while the plan is on sale", () => {
    expect(
      periodPayable(plan, {
        ...member,
        periodStart: "2027-04-01",
        today: "2027-01-31",
      }),
    ).toBe(true);
  });

  it("after the sale, pays only periods that start by the date", () => {
    const today = "2027-02-01";
    expect(
      periodPayable(plan, { ...member, periodStart: "2027-02-28", today }),
    ).toBe(true);
    expect(
      periodPayable(plan, { ...member, periodStart: "2027-03-01", today }),
    ).toBe(false);
  });

  it("does not limit a plan with no date or a membership started after it", () => {
    const today = "2027-03-05";
    const periodStart = "2027-04-01";
    expect(
      periodPayable(
        { ...plan, membersKeepUntil: null },
        { ...member, periodStart, today },
      ),
    ).toBe(true);
    expect(
      periodPayable(plan, { startsOn: "2027-03-01", periodStart, today }),
    ).toBe(true);
  });

  it("limits a plan whose sale has not started", () => {
    expect(
      periodPayable(
        { ...plan, onSaleFrom: "2027-06-01", onSaleUntil: null },
        { ...member, periodStart: "2027-03-01", today: "2027-02-01" },
      ),
    ).toBe(false);
  });
});

describe("keepUntilNotice", () => {
  it("names the plan and the last day", () => {
    expect(keepUntilNotice("Founders", "2027-02-28")).toBe(
      "Your plan, Founders, ends on 28 Feb 2027. After that, choose a new plan.",
    );
  });
});

describe("keepUntilBookingReason", () => {
  it("asks for payment when the class period can still be paid", () => {
    expect(keepUntilBookingReason("2027-01-31", true)).toBe(
      "Your plan ends on 31 Jan 2027. Pay for the period of this class to book it.",
    );
  });

  it("names the last day when it cannot", () => {
    expect(keepUntilBookingReason("2027-01-31", false)).toBe(
      "Your plan ends on 31 Jan 2027. You can book classes up to that day.",
    );
  });
});

describe("keepUntilDateProblem", () => {
  const sale = { onSaleFrom: null, onSaleUntil: "2027-01-31" };

  it("refuses a day before the last day on sale", () => {
    expect(keepUntilDateProblem(sale, "2027-01-30")).toBe(
      "Members keep it until cannot be before the last day on sale.",
    );
  });

  it("allows the last day on sale, a later day, no day or no sale end", () => {
    expect(keepUntilDateProblem(sale, "2027-01-31")).toBeNull();
    expect(keepUntilDateProblem(sale, "2027-03-01")).toBeNull();
    expect(keepUntilDateProblem(sale, null)).toBeNull();
    expect(
      keepUntilDateProblem({ ...sale, onSaleUntil: null }, "2026-01-01"),
    ).toBeNull();
  });
});

describe("saleDatesLabel", () => {
  it("names the dates that are set", () => {
    expect(saleDatesLabel({ onSaleFrom: null, onSaleUntil: null })).toBe(
      "No dates",
    );
    expect(
      saleDatesLabel({ onSaleFrom: "2027-01-01", onSaleUntil: null }),
    ).toBe("From 1 Jan 2027");
    expect(
      saleDatesLabel({ onSaleFrom: null, onSaleUntil: "2027-03-31" }),
    ).toBe("Until 31 Mar 2027");
    expect(
      saleDatesLabel({ onSaleFrom: "2027-01-01", onSaleUntil: "2027-03-31" }),
    ).toBe("From 1 Jan 2027 until 31 Mar 2027");
  });
});

const held = (over: Partial<BannerMembership> = {}): BannerMembership => ({
  assignmentId: "a1",
  planName: "Unlimited",
  status: "active",
  covers: true,
  paymentRequired: true,
  paymentStatus: "unpaid",
  held: false,
  awaitingStaff: false,
  firstMonth: true,
  deadline: NOW,
  ...over,
});

const banner = (
  memberships: BannerMembership[],
  over: Partial<Parameters<typeof membershipBanner>[0]> = {},
) =>
  membershipBanner({
    paymentsOn: true,
    activeStudent: true,
    memberships,
    choosable: 2,
    now: NOW,
    ...over,
  })?.kind ?? null;

describe("membershipBanner", () => {
  it("says nothing while payments are off or the student is not approved", () => {
    expect(banner([], { paymentsOn: false })).toBeNull();
    expect(banner([], { activeStudent: false })).toBeNull();
  });

  it("asks a student with no plan to choose one", () => {
    expect(banner([])).toBe("choose_plan");
    expect(banner([held({ covers: false })])).toBe("choose_plan");
    expect(banner([held({ status: "cancelled" })])).toBe("choose_plan");
    expect(banner([held({ paymentStatus: "confirmed", ended: true })])).toBe(
      "choose_plan",
    );
    expect(banner([], { choosable: 0 })).toBe("no_plans");
  });

  it("tells a student with a paused plan to ask the gym", () => {
    expect(banner([held({ status: "suspended" })])).toBe("paused");
    expect(banner([held({ status: "suspended", covers: false })])).toBe(
      "choose_plan",
    );
    expect(
      banner([
        held({ status: "suspended" }),
        held({ assignmentId: "a2", paymentStatus: "confirmed" }),
      ]),
    ).toBeNull();
  });

  it("asks to finish paying a chosen plan", () => {
    expect(banner([held()])).toBe("finish_payment");
  });

  it("names a payment waiting for staff", () => {
    expect(banner([held({ paymentStatus: "reported" })])).toBe("waiting_check");
    expect(
      banner([held({ paymentStatus: "reported", awaitingStaff: true })]),
    ).toBe("waiting_cash");
    expect(
      banner([
        held({
          paymentStatus: "reported",
          awaitingStaff: true,
          firstMonth: false,
          deadline: LATER,
        }),
      ]),
    ).toBe("waiting_check");
  });

  it("names a declined payment", () => {
    expect(banner([held({ paymentStatus: "rejected" })])).toBe("rejected");
    expect(banner([held({ held: true })])).toBe("rejected");
  });

  it("warns about a renewal in and after the grace days", () => {
    expect(banner([held({ firstMonth: false, deadline: LATER })])).toBe(
      "renew_due",
    );
    expect(banner([held({ firstMonth: false })])).toBe("renew_overdue");
  });

  it("is quiet when the month is paid or free", () => {
    expect(banner([held({ paymentStatus: "confirmed" })])).toBeNull();
    expect(banner([held({ paymentRequired: false })])).toBeNull();
    expect(
      banner([
        held(),
        held({ assignmentId: "a2", paymentStatus: "confirmed" }),
      ]),
    ).toBeNull();
  });
});

describe("canSwapChosenPlan", () => {
  const chosen = {
    chosenBySelf: true,
    firstMonth: true,
    paymentStatus: "unpaid" as const,
    referenced: false,
  };

  it("lets a student swap only an unpaid plan they chose this month", () => {
    expect(canSwapChosenPlan(chosen)).toBe(true);
    expect(canSwapChosenPlan({ ...chosen, chosenBySelf: false })).toBe(false);
    expect(canSwapChosenPlan({ ...chosen, firstMonth: false })).toBe(false);
    expect(canSwapChosenPlan({ ...chosen, paymentStatus: "reported" })).toBe(
      false,
    );
    expect(canSwapChosenPlan({ ...chosen, referenced: true })).toBe(false);
  });
});

describe("membershipBannerText", () => {
  it("names the plan and whether booking is blocked", () => {
    expect(
      membershipBannerText(
        { kind: "finish_payment", planName: "Unlimited", assignmentId: "a1" },
        "Europe/Lisbon",
      ),
    ).toEqual({
      text: "Finish paying for Unlimited to book classes.",
      blocking: true,
      action: "Pay now",
    });
    expect(
      membershipBannerText(
        {
          kind: "renew_due",
          planName: "Unlimited",
          assignmentId: "a1",
          deadline: LATER,
        },
        "Europe/Lisbon",
      ),
    ).toMatchObject({ blocking: false, action: "Pay now" });
    expect(
      membershipBannerText({ kind: "no_plans" }, "Europe/Lisbon").action,
    ).toBeNull();
  });
});

describe("cashPaidOnProblem", () => {
  it("accepts today and recent days", () => {
    expect(cashPaidOnProblem("2026-11-03", "2026-11-03")).toBeNull();
    expect(cashPaidOnProblem("2026-09-02", "2026-11-03")).toBeNull();
  });

  it("refuses a day after today", () => {
    expect(cashPaidOnProblem("2026-11-04", "2026-11-03")).toBe("future");
  });

  it("refuses a day more than 62 days ago", () => {
    expect(cashPaidOnProblem("2026-09-01", "2026-11-03")).toBe("too_old");
  });

  it("gives the earliest day the rule accepts", () => {
    const earliest = cashPaidOnEarliest("2026-11-03");
    expect(earliest).toBe("2026-09-02");
    expect(cashPaidOnProblem(earliest, "2026-11-03")).toBeNull();
  });
});
