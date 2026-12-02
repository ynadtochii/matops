import type { Money } from "./plan-price";
import { formatMoney } from "./payments";

export type PayFilter = "all" | "unpaid" | "due" | "check" | "none";

export interface MemberPay {
  paid: boolean;
  claimed: boolean;
  paymentRequired: boolean;
  validUntil: string | null;
  deadline: Date;
  amount: Money | null;
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function payMatches(
  pay: MemberPay | null,
  filter: PayFilter,
  now: Date,
  inAWeek: string,
): boolean {
  if (filter === "all") return true;
  if (filter === "none") return pay === null;
  if (!pay?.paymentRequired) return false;
  if (filter === "check") return pay.claimed;
  if (filter === "unpaid") return !pay.paid && !pay.claimed;
  if (pay.paid) return pay.validUntil !== null && pay.validUntil <= inAWeek;
  const left = pay.deadline.getTime() - now.getTime();
  return !pay.claimed && left > 0 && left <= WEEK_MS;
}

export function paySummary(pays: readonly (MemberPay | null)[]): string {
  const billed = pays.flatMap((p) => (p?.paymentRequired ? [p] : []));
  const paid = billed.filter((p) => p.paid);
  const totals = new Map<string, number>();
  for (const p of paid) {
    if (p.amount) {
      totals.set(
        p.amount.currency,
        (totals.get(p.amount.currency) ?? 0) + p.amount.priceMinor,
      );
    }
  }
  return [
    `${paid.length} paid now`,
    `${billed.filter((p) => !p.paid && !p.claimed).length} unpaid`,
    `${billed.filter((p) => p.claimed).length} to check`,
    `${pays.filter((p) => p === null).length} with no membership`,
    ...[...totals].map(
      ([currency, minor]) =>
        `${formatMoney(minor, currency)} paid for current periods`,
    ),
  ].join(" · ");
}
