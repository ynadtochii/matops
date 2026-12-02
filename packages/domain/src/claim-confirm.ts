import type { PeriodSchedule } from "./membership-period";
import { addDays, periodStart } from "./membership-period";

export function claimStartDay(claim: {
  cashPaidOn: string | null;
  reportedOn: string;
}): string {
  return claim.cashPaidOn ?? claim.reportedOn;
}

export function canMoveClaimStart(input: {
  claimFirstMonth: string;
  schedule: PeriodSchedule;
  anyConfirmed: boolean;
}): boolean {
  return (
    input.claimFirstMonth === input.schedule.startMonth &&
    input.schedule.periodAnchor === null &&
    !input.anyConfirmed
  );
}

export function claimStartMin(
  reportedOn: string,
  periodWeeks?: number | null,
): string {
  const monthBack = periodStart(reportedOn, -1);
  if (!periodWeeks) return monthBack;
  const periodBack = addDays(reportedOn, -7 * periodWeeks);
  return periodBack < monthBack ? periodBack : monthBack;
}

export type ClaimStartProblem = "after_today" | "too_early";

export function claimStartProblem(input: {
  startsOn: string;
  today: string;
  reportedOn: string;
  periodWeeks?: number | null;
}): ClaimStartProblem | null {
  if (input.startsOn > input.today) return "after_today";
  if (input.startsOn < claimStartMin(input.reportedOn, input.periodWeeks))
    return "too_early";
  return null;
}
