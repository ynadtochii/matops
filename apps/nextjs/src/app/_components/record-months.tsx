"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { RouterOutputs } from "@matops/api";
import {
  formatDay,
  formatMoney,
  MAX_UPFRONT_MONTHS,
  minimumPeriodsLabel,
  packLabel,
  paidOnProblem,
  paymentBreakdown,
  periodNoun,
  periodsLabel,
  periodStart,
  RECORD_BACKDATE_MONTHS,
  upfrontRuleLabel,
} from "@matops/domain";
import { ConfirmDialog } from "@matops/ui/alert-dialog";
import { Button } from "@matops/ui/button";
import { Checkbox } from "@matops/ui/checkbox";
import { Dialog, DialogContent, DialogTitle } from "@matops/ui/dialog";
import { FieldError } from "@matops/ui/field";
import { Input } from "@matops/ui/input";
import { Label } from "@matops/ui/label";
import { Select } from "@matops/ui/select";
import { Textarea } from "@matops/ui/textarea";
import { toast } from "@matops/ui/toast";

import { useTRPC } from "~/trpc/react";
import { useOrganization } from "./entity";

type Held = RouterOutputs["accessPlan"]["forUser"][number];
type Plan = RouterOutputs["accessPlan"]["list"][number];

export function RecordMonthsDialog({
  memberName,
  held,
  plan,
  onOpenChange,
}: {
  memberName: string;
  held: Held;
  plan: Plan | undefined;
  onOpenChange: (open: boolean) => void;
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const owner = useOrganization().role === "owner";
  const methods = useQuery(trpc.paymentMethod.list.queryOptions());
  const currency = plan?.currentAmount?.currency ?? plan?.currency ?? "EUR";
  const monthly = plan?.currentAmount?.priceMinor ?? plan?.priceMinor ?? 0;
  const lowest = held.lowestPeriods;
  const pack = plan?.pack ?? null;
  const [months, setMonths] = useState(
    String(pack ? 1 : lowest > 1 ? lowest : 3),
  );
  const [methodId, setMethodId] = useState("");
  const [waiveJoiningFee, setWaiveJoiningFee] = useState(false);
  const [total, setTotal] = useState("");
  const [note, setNote] = useState("");
  const today = held.today;
  const weeks = held.periodWeeks;
  const nouns = `${periodNoun(weeks)}s`;
  const Nouns = weeks ? "Periods" : "Months";
  const [paidOn, setPaidOn] = useState(today);
  const [error, setError] = useState<string | null>(null);
  const count = Number(months);
  const minAllowed = owner ? 1 : lowest;
  const valid =
    Number.isInteger(count) &&
    count >= minAllowed &&
    count <= MAX_UPFRONT_MONTHS;
  const belowMinimum = owner && valid && count < lowest;
  const activeJoiningFee = waiveJoiningFee ? 0 : held.joiningFeeMinor;
  const quote = valid
    ? paymentBreakdown(monthly, plan?.discount ?? null, count, activeJoiningFee)
    : null;

  const record = useMutation(
    trpc.accessPlan.recordPurchase.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries(trpc.accessPlan.pathFilter());
        toast.success(pack ? "Payment recorded" : `${Nouns} recorded as paid`);
        onOpenChange(false);
      },
      onError: (e) => setError(e.message || "Couldn't record that."),
    }),
  );

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>
          {pack
            ? `Record payment for ${memberName}, ${held.planName}`
            : `Record ${nouns} paid for ${memberName}, ${held.planName}`}
        </DialogTitle>
        <p className="text-muted-foreground text-sm">
          {pack
            ? `The pack gives ${packLabel(pack.classes, pack.weeks)} from the Paid on day.`
            : held.periodMode === "monthly"
              ? "Months start on the 1st, from the month of the paid on day, or after the months already paid."
              : `The ${nouns} start on the Paid on day. If that period is already paid or waiting for a check, they start after it.`}
          {plan?.discount
            ? ` ${upfrontRuleLabel(plan.discount, currency, weeks)}.`
            : ""}
          {lowest > 1
            ? ` ${minimumPeriodsLabel(lowest, weeks)} on the first payment.`
            : ""}
        </p>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid) {
              setError(
                `Pick ${minAllowed} to ${MAX_UPFRONT_MONTHS} ${nouns}.`,
              );
              return;
            }
            const custom = total.trim()
              ? Math.round(Number(total.replace(",", ".")) * 100)
              : undefined;
            if (custom !== undefined && !(custom >= 0)) {
              setError("Give the total as a number, like 135 or 135.50.");
              return;
            }
            if (owner && paidOnProblem(paidOn, today)) {
              setError(
                `Pick today or a day in the last ${RECORD_BACKDATE_MONTHS} months.`,
              );
              return;
            }
            setError(null);
            record.mutate({
              assignmentId: held.id,
              months: count,
              ...(owner ? { paidOn } : {}),
              ...(owner && waiveJoiningFee ? { waiveJoiningFee: true } : {}),
              ...(custom !== undefined ? { totalMinor: custom } : {}),
              ...(methodId ? { methodId } : {}),
              ...(note.trim() ? { note: note.trim() } : {}),
            });
          }}
        >
          {!pack && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="record-months">{Nouns}</Label>
              <Input
                id="record-months"
                inputMode="numeric"
                className="w-24"
                value={months}
                onChange={(e) => setMonths(e.target.value)}
              />
              {belowMinimum && (
                <p className="text-warning text-xs">
                  This plan normally requires{" "}
                  {minimumPeriodsLabel(lowest, weeks)?.toLowerCase()} on the
                  first payment. Recording {periodsLabel(count, weeks)} as an
                  owner override.
                </p>
              )}
            </div>
          )}
          {owner ? (
            <div className="flex flex-col gap-2">
              <Label htmlFor="record-paid-on">Paid on</Label>
              <Input
                id="record-paid-on"
                type="date"
                className="w-44"
                value={paidOn}
                min={periodStart(today, -RECORD_BACKDATE_MONTHS)}
                max={today}
                onChange={(e) => setPaidOn(e.target.value)}
              />
            </div>
          ) : (
            <p className="text-sm">Paid on today, {formatDay(today)}.</p>
          )}
          {owner && held.joiningFeeMinor > 0 && (
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={waiveJoiningFee}
                onCheckedChange={(checked) =>
                  setWaiveJoiningFee(checked === true)
                }
              />
              <span>
                Waive joining fee (
                {formatMoney(held.joiningFeeMinor, currency)})
              </span>
            </label>
          )}
          {quote &&
            (held.joiningFeeMinor > 0 ? (
              <dl className="bg-surface-1 flex flex-col gap-1 rounded-md p-3 text-sm tabular-nums">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">
                    {periodsLabel(count, weeks)}
                  </dt>
                  <dd>{formatMoney(quote.fullMinor, currency)}</dd>
                </div>
                {quote.savingMinor > 0 && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-success">Pay ahead discount</dt>
                    <dd className="text-success">
                      −{formatMoney(quote.savingMinor, currency)}
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">
                    Joining fee (one-time)
                  </dt>
                  <dd>
                    {waiveJoiningFee
                      ? "Waived"
                      : formatMoney(held.joiningFeeMinor, currency)}
                  </dd>
                </div>
                <div className="border-border mt-1 flex items-center justify-between gap-3 border-t pt-1 font-semibold">
                  <dt>Total</dt>
                  <dd>{formatMoney(quote.totalMinor, currency)}</dd>
                </div>
              </dl>
            ) : (
              <p className="bg-surface-1 rounded-md p-3 text-sm">
                {weeks && !pack ? `${periodsLabel(count, weeks)}. ` : ""}
                Total{" "}
                <span className="font-semibold tabular-nums">
                  {formatMoney(quote.totalMinor, currency)}
                </span>
                {quote.savingMinor > 0 &&
                  `, ${formatMoney(quote.savingMinor, currency)} off`}
                .
              </p>
            ))}
          {owner && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="record-total">
                Different total{" "}
                <span className="text-muted-foreground font-normal">
                  (optional, owner only)
                </span>
              </Label>
              <Input
                id="record-total"
                inputMode="decimal"
                className="w-36"
                placeholder={
                  quote ? (quote.totalMinor / 100).toFixed(2) : undefined
                }
                value={total}
                onChange={(e) => setTotal(e.target.value)}
              />
            </div>
          )}
          <div className="flex flex-col gap-2">
            <Label htmlFor="record-method">How they paid</Label>
            <Select
              id="record-method"
              value={methodId}
              onChange={(e) => setMethodId(e.target.value)}
            >
              <option value="">Not recorded</option>
              {(methods.data ?? []).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="record-note">
              Note{" "}
              <span className="text-muted-foreground font-normal">
                (optional)
              </span>
            </Label>
            <Textarea
              id="record-note"
              rows={2}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          {error && <FieldError>{error}</FieldError>}
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" busy={record.isPending}>
              Record as paid
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function PurchaseList({ held }: { held: Held }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const owner = useOrganization().role === "owner";
  const discard = useMutation(
    trpc.accessPlan.discardPurchase.mutationOptions({
      onSuccess: async (result) => {
        await queryClient.invalidateQueries(trpc.accessPlan.pathFilter());
        toast.success(
          result.dropped === 1
            ? "1 month removed"
            : `${result.dropped} months removed`,
        );
      },
      onError: (e) => toast.error(e.message || "Couldn't discard that."),
    }),
  );
  if (held.purchases.length === 0) return null;

  return (
    <ul className="flex flex-col gap-1">
      {held.purchases.map((p) => (
        <li
          key={p.id}
          className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-xs"
        >
          <span>
            {p.months === 1 ? "First payment" : "Paid ahead"}: {p.label} ·{" "}
            {formatMoney(p.totalMinor, p.currency)}
            {p.joiningFeeMinor > 0
              ? ` (includes ${formatMoney(p.joiningFeeMinor, p.currency)} joining fee)`
              : p.joiningFeeWaived
                ? " (joining fee waived)"
                : ""}
          </span>
          {owner && (
            <ConfirmDialog
              title="Discard this payment?"
              description="Its months after this one stop counting, so the student can choose again. Months already used stay paid. MatOps does not refund; settle any money yourself."
              confirmLabel="Discard"
              onConfirm={async () => {
                await discard.mutateAsync({ purchaseId: p.id });
              }}
              trigger={
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 min-h-7 px-2"
                  busy={
                    discard.isPending && discard.variables.purchaseId === p.id
                  }
                >
                  Discard
                </Button>
              }
            />
          )}
        </li>
      ))}
    </ul>
  );
}
