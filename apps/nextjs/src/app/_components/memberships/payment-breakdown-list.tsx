import { formatMoney, periodsLabel, perPeriodLabel } from "@matops/domain";

export function PaymentBreakdownList({
  periods,
  periodWeeks,
  monthlyMinor,
  fullMinor,
  savingMinor,
  joiningFeeMinor,
  joiningFeeWaived = false,
  totalMinor,
  totalLabel = "Total",
  currency,
  className = "bg-surface-1 flex flex-col gap-1.5 rounded-md p-3 text-sm tabular-nums",
}: {
  periods: number;
  periodWeeks?: number | null;
  monthlyMinor?: number | null;
  fullMinor: number;
  savingMinor: number;
  joiningFeeMinor: number;
  joiningFeeWaived?: boolean;
  totalMinor: number | null;
  totalLabel?: string;
  currency: string;
  className?: string;
}) {
  return (
    <dl className={className}>
      <div className="flex items-center justify-between gap-3">
        <dt className="text-muted-foreground">
          {periodsLabel(periods, periodWeeks)}
          {monthlyMinor != null && (
            <>
              {" "}
              ({formatMoney(monthlyMinor, currency)}{" "}
              {perPeriodLabel(periodWeeks)})
            </>
          )}
        </dt>
        <dd>{formatMoney(fullMinor, currency)}</dd>
      </div>
      {savingMinor > 0 && (
        <div className="flex items-center justify-between gap-3">
          <dt className="text-success">Pay ahead discount</dt>
          <dd className="text-success">
            −{formatMoney(savingMinor, currency)}
          </dd>
        </div>
      )}
      {(joiningFeeMinor > 0 || joiningFeeWaived) && (
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted-foreground">Joining fee (one-time)</dt>
          <dd>
            {joiningFeeWaived
              ? "Waived"
              : formatMoney(joiningFeeMinor, currency)}
          </dd>
        </div>
      )}
      {totalMinor !== null && (
        <div className="border-border mt-1 flex items-center justify-between gap-3 border-t pt-1.5 font-semibold">
          <dt>{totalLabel}</dt>
          <dd>{formatMoney(totalMinor, currency)}</dd>
        </div>
      )}
    </dl>
  );
}
