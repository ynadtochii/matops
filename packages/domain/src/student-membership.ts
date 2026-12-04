import type { Money } from "./plan-price";
import { keepUntilBinds } from "./membership-access";
import { formatDeadline } from "./membership-month";
import { formatDay } from "./membership-period";

export interface PlanOffer {
  id: string;
  archived: boolean;
  staffOnly: boolean;
  entityIds: string[];
  amount: Money | null;
  cardLink: boolean;
  waysToPay: number;
  onSaleFrom: string | null;
  onSaleUntil: string | null;
}

export interface SaleDates {
  onSaleFrom: string | null;
  onSaleUntil: string | null;
}

export type SaleState = "upcoming" | "on" | "ended";

export function saleState(sale: SaleDates, today: string): SaleState {
  if (sale.onSaleFrom !== null && today < sale.onSaleFrom) return "upcoming";
  if (sale.onSaleUntil !== null && today > sale.onSaleUntil) return "ended";
  return "on";
}

export function saleDatesLabel(sale: SaleDates): string {
  const from = sale.onSaleFrom && formatDay(sale.onSaleFrom);
  const until = sale.onSaleUntil && formatDay(sale.onSaleUntil);
  if (from && until) return `From ${from} until ${until}`;
  if (from) return `From ${from}`;
  if (until) return `Until ${until}`;
  return "No dates";
}

export interface PlanDates extends SaleDates {
  membersKeepUntil: string | null;
}

export function periodPayable(
  plan: PlanDates,
  input: { startsOn: string; periodStart: string; today: string },
): boolean {
  if (!keepUntilBinds(plan.membersKeepUntil, input.startsOn)) return true;
  if (saleState(plan, input.today) === "on") return true;
  return input.periodStart <= plan.membersKeepUntil;
}

export function keepUntilNotice(planName: string, until: string): string {
  return `Your plan, ${planName}, ends on ${formatDay(until)}. After that, choose a new plan.`;
}

export function keepUntilRefusal(until: string): string {
  return `This plan ends on ${formatDay(until)}. A payment can only cover periods that start by then.`;
}

export function keepUntilBookingReason(
  until: string,
  periodPayable: boolean,
): string {
  return periodPayable
    ? `Your plan ends on ${formatDay(until)}. Pay for the period of this class to book it.`
    : `Your plan ends on ${formatDay(until)}. You can book classes up to that day.`;
}

export function keepUntilDateProblem(
  sale: SaleDates,
  until: string | null,
): string | null {
  if (until === null || sale.onSaleUntil === null) return null;
  return until < sale.onSaleUntil
    ? "Members keep it until cannot be before the last day on sale."
    : null;
}

export function choosablePlans<T extends PlanOffer>(
  plans: readonly T[],
  input: { entityId: string; today: string },
): T[] {
  return plans
    .filter(
      (p) =>
        !p.archived &&
        !p.staffOnly &&
        p.entityIds.includes(input.entityId) &&
        p.amount !== null &&
        p.amount.priceMinor > 0 &&
        (p.cardLink || p.waysToPay > 0) &&
        saleState(p, input.today) === "on",
    )
    .sort(
      (a, b) =>
        (a.amount?.priceMinor ?? 0) - (b.amount?.priceMinor ?? 0) ||
        a.id.localeCompare(b.id),
    );
}

export interface BannerMembership {
  assignmentId: string;
  planName: string;
  status: string;
  covers: boolean;
  paymentRequired: boolean;
  paymentStatus: "unpaid" | "reported" | "confirmed" | "rejected";
  held: boolean;
  awaitingStaff: boolean;
  firstMonth: boolean;
  ended?: boolean;
  deadline: Date;
}

export type MembershipBanner =
  | { kind: "choose_plan" }
  | { kind: "no_plans" }
  | { kind: "paused"; planName: string }
  | { kind: "finish_payment"; planName: string; assignmentId: string }
  | { kind: "waiting_check"; planName: string }
  | { kind: "waiting_cash"; planName: string }
  | { kind: "rejected"; planName: string }
  | {
      kind: "renew_due";
      planName: string;
      assignmentId: string;
      deadline: Date;
    }
  | { kind: "renew_overdue"; planName: string; assignmentId: string };

export function suspendedMembership<
  T extends { status: string; covers: boolean },
>(memberships: readonly T[]): T | undefined {
  return memberships.find((m) => m.covers && m.status === "suspended");
}

export function membershipBanner(input: {
  paymentsOn: boolean;
  activeStudent: boolean;
  memberships: readonly BannerMembership[];
  choosable: number;
  now: Date;
}): MembershipBanner | null {
  if (!input.paymentsOn || !input.activeStudent) return null;
  const covering = input.memberships.filter(
    (m) => m.status === "active" && m.covers && m.ended !== true,
  );
  if (covering.length === 0) {
    const paused = suspendedMembership(input.memberships);
    if (paused) return { kind: "paused", planName: paused.planName };
    return input.choosable > 0 ? { kind: "choose_plan" } : { kind: "no_plans" };
  }
  if (
    covering.some((m) => !m.paymentRequired || m.paymentStatus === "confirmed")
  ) {
    return null;
  }

  const declined = covering.find(
    (m) => m.held || m.paymentStatus === "rejected",
  );
  if (declined) return { kind: "rejected", planName: declined.planName };
  const checking = covering.find(
    (m) =>
      m.paymentStatus === "reported" &&
      (!m.awaitingStaff || input.now.getTime() < m.deadline.getTime()),
  );
  if (checking) return { kind: "waiting_check", planName: checking.planName };
  const cash = covering.find((m) => m.paymentStatus === "reported");
  if (cash) return { kind: "waiting_cash", planName: cash.planName };

  const due = covering.find((m) => input.now.getTime() < m.deadline.getTime());
  if (due) {
    return {
      kind: "renew_due",
      planName: due.planName,
      assignmentId: due.assignmentId,
      deadline: due.deadline,
    };
  }
  const [unpaid] = covering;
  if (!unpaid) return null;
  return unpaid.firstMonth
    ? {
        kind: "finish_payment",
        planName: unpaid.planName,
        assignmentId: unpaid.assignmentId,
      }
    : {
        kind: "renew_overdue",
        planName: unpaid.planName,
        assignmentId: unpaid.assignmentId,
      };
}

export function canSwapChosenPlan(input: {
  chosenBySelf: boolean;
  firstMonth: boolean;
  paymentStatus: "unpaid" | "reported" | "confirmed" | "rejected";
  referenced: boolean;
}): boolean {
  return (
    input.chosenBySelf &&
    input.firstMonth &&
    input.paymentStatus === "unpaid" &&
    !input.referenced
  );
}

export const CASH_PAID_ON_MAX_DAYS = 62;

export function cashPaidOnEarliest(today: string): string {
  const day = new Date(`${today}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() - CASH_PAID_ON_MAX_DAYS);
  return day.toISOString().slice(0, 10);
}

export function cashPaidOnProblem(
  paidOn: string,
  today: string,
): "future" | "too_old" | null {
  if (paidOn > today) return "future";
  const days =
    (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${paidOn}T00:00:00Z`)) /
    86_400_000;
  return days > CASH_PAID_ON_MAX_DAYS ? "too_old" : null;
}

export interface MembershipBannerText {
  text: string;
  blocking: boolean;
  action: string | null;
}

export function membershipBannerText(
  banner: MembershipBanner,
  timeZone: string,
): MembershipBannerText {
  switch (banner.kind) {
    case "choose_plan":
      return {
        text: "Choose a membership to book classes.",
        blocking: true,
        action: "Choose a plan",
      };
    case "no_plans":
      return {
        text: "Your gym has not set up memberships yet, so booking is closed. Ask the gym.",
        blocking: true,
        action: null,
      };
    case "paused":
      return {
        text: `Your membership for ${banner.planName} is paused, so booking is closed. Ask your gym to restore it.`,
        blocking: true,
        action: null,
      };
    case "finish_payment":
      return {
        text: `Finish paying for ${banner.planName} to book classes.`,
        blocking: true,
        action: "Pay now",
      };
    case "waiting_check":
      return {
        text: `Your gym is checking your payment for ${banner.planName}. You can book meanwhile.`,
        blocking: false,
        action: null,
      };
    case "waiting_cash":
      return {
        text: `Waiting for your gym to confirm your cash payment for ${banner.planName}. Booking opens once they do.`,
        blocking: true,
        action: null,
      };
    case "rejected":
      return {
        text: `Your payment for ${banner.planName} was not accepted. Contact your gym.`,
        blocking: true,
        action: null,
      };
    case "renew_due":
      return {
        text: `Pay for ${banner.planName} before ${formatDeadline(banner.deadline, timeZone)} to keep booking.`,
        blocking: false,
        action: "Pay now",
      };
    case "renew_overdue":
      return {
        text: `Pay for ${banner.planName} to book classes again.`,
        blocking: true,
        action: "Pay now",
      };
  }
}
