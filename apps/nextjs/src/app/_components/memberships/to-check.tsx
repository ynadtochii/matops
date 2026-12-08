"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, ExternalLink, FileText } from "lucide-react";

import {
  entityHref,
  formatDay,
  formatMoney,
  paymentBreakdown,
  periodsLabel,
  perPeriodLabel,
} from "@matops/domain";
import { cn } from "@matops/ui";
import { Badge } from "@matops/ui/badge";
import { Button } from "@matops/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@matops/ui/collapsible";
import { FOCUS_RING } from "@matops/ui/motion";
import { toast } from "@matops/ui/toast";

import { dateFmt } from "~/lib/format";
import { useTRPC } from "~/trpc/react";
import { Eyebrow, LIST, SectionHeading } from "../primitives";
import { SkeletonRows } from "../skeletons";
import { ErrorState } from "../states";
import { ConfirmClaimDialog } from "./confirm-claim";

export function useToCheckCount(enabled: boolean) {
  const trpc = useTRPC();
  const card = useQuery({
    ...trpc.cardPayment.toReview.queryOptions(),
    enabled,
  });
  const claims = useQuery({
    ...trpc.accessPlan.claims.queryOptions(),
    enabled,
  });
  const review = useQuery({
    ...trpc.accessPlan.bookingsToReview.queryOptions({ limit: 50 }),
    enabled,
  });
  return {
    count:
      (card.data?.length ?? 0) +
      (claims.data?.length ?? 0) +
      (review.data?.items.length ?? 0),
    loaded: ![card, claims, review].some((q) => q.isPending),
  };
}

export function PaymentsToCheck() {
  const { count, loaded } = useToCheckCount(true);
  if (loaded && count === 0) return null;
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <Eyebrow>Payments to check</Eyebrow>
      <ClaimsWaiting />
      <CardPaymentsToCheck />
      <BookingAccessQueue />
    </div>
  );
}

/**
 * Card payments the gym's Stripe reported that MatOps could not match to a
 * month on its own (ADR 157): no reference, a different amount, a rejected
 * month, or a month already paid.
 */
function CardPaymentsToCheck() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const rows = useQuery(trpc.cardPayment.toReview.queryOptions());
  const dismiss = useMutation(
    trpc.cardPayment.dismiss.mutationOptions({
      onSuccess: () =>
        queryClient.invalidateQueries(trpc.cardPayment.toReview.pathFilter()),
      onError: (e) =>
        toast.error(e.message || "Couldn't hide that payment. Try again."),
    }),
  );

  if (rows.isPending || rows.isError || rows.data.length === 0) return null;

  return (
    <section className="flex min-w-0 flex-col gap-4">
      <SectionHeading count={rows.data.length}>
        Card payments to check
      </SectionHeading>
      <p className="text-muted-foreground -mt-2 text-sm">
        Your Stripe reported these payments, and MatOps needs you to look at
        them. Each line says why. Check them in Stripe, mark the month by hand
        if needed, then hide them.
      </p>
      <ul className={LIST}>
        {rows.data.map((p) => (
          <li
            key={p.id}
            className="flex min-h-11 flex-wrap items-center gap-3 px-4 py-3"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate font-medium">
                {p.name ?? "Unknown student"}
                {" · "}
                {formatMoney(p.amountMinor, p.currency)}
                {p.month ? ` · period from ${formatDay(p.month)}` : ""}
              </span>
              <span className="text-muted-foreground text-sm">
                {p.outcome === "paid_twice" && <Badge>Paid twice</Badge>}{" "}
                {p.reason}
              </span>
              <span className="text-muted-foreground text-xs tabular-nums">
                {dateFmt.format(new Date(p.createdAt))}
              </span>
            </div>
            <Button
              size="sm"
              variant="outline"
              busy={dismiss.isPending && dismiss.variables.id === p.id}
              onClick={() => dismiss.mutate({ id: p.id })}
            >
              Hide
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Claims waiting for an answer (ADR 127).
 *
 * Confirm opens a dialog with the start day and months taken from the claim
 * (ADR 164). Reject clears the claim and changes nothing else, so the member
 * can send the money and say so again.
 */
function ClaimsWaiting() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const claims = useQuery(trpc.accessPlan.claims.queryOptions());

  const invalidate = async () => {
    await queryClient.invalidateQueries(trpc.accessPlan.pathFilter());
    await queryClient.invalidateQueries(
      trpc.stats.navigationSummary.pathFilter(),
    );
  };
  const onError = (e: { message: string }) =>
    toast.error(
      e.message || "Couldn't finish that. Check your connection and try again.",
    );

  const [confirming, setConfirming] = useState<string | null>(null);
  const reject = useMutation(
    trpc.accessPlan.rejectClaim.mutationOptions({
      onSuccess: async () => {
        await invalidate();
        toast.success("Claim rejected");
      },
      onError,
    }),
  );

  if (claims.isPending) return <SkeletonRows rows={2} inList />;
  if (claims.isError)
    return (
      <ErrorState
        label="payment claims"
        onRetry={() => void claims.refetch()}
      />
    );
  const rows = claims.data;
  // The usual state of this section is empty, and an empty heading above the
  // month board would push the work down the page every day to say nothing.
  // The tab carries the count, so silence here is the honest shape.
  if (rows.length === 0) return null;

  return (
    <section className="flex min-w-0 flex-col gap-4">
      <SectionHeading count={rows.length}>Payment claims</SectionHeading>
      <p className="text-muted-foreground -mt-2 text-sm">
        Members who say they have paid. Confirm each one against your bank, or
        with the person who took the cash.
      </p>
      <ul className={LIST}>
        {rows.map((c) => {
          const busy =
            reject.isPending &&
            reject.variables.assignmentId === c.assignmentId;
          const weeks = c.confirm.schedule.periodWeeks;
          const months = c.confirm.months;
          const currency = c.confirm.currency ?? "EUR";
          const breakdown =
            c.confirm.monthlyMinor !== null
              ? paymentBreakdown(
                  c.confirm.monthlyMinor,
                  c.confirm.rule,
                  months,
                  c.confirm.joiningFeeMinor,
                )
              : null;
          const totalMinor = c.confirm.totalMinor ?? breakdown?.totalMinor ?? null;
          const rangeLabel =
            c.purchase && c.purchase.months > 1
              ? `${formatDay(c.month)} to ${c.purchase.lastMonthLabel}`
              : c.monthLabel;
          const methodSummary = c.cashPaidToName
            ? `Cash, paid to ${c.cashPaidToName}${
                c.cashPaidOn
                  ? ` on ${dateFmt.format(new Date(`${c.cashPaidOn}T12:00:00`))}`
                  : ""
              }`
            : c.methodLabel;
          return (
            <li key={`${c.assignmentId}:${c.month}`}>
              <Collapsible className="group">
                <div className="flex min-h-11 flex-wrap items-center gap-3 px-4 py-3">
                  <CollapsibleTrigger asChild>
                    <button
                      type="button"
                      className={cn(
                        FOCUS_RING,
                        "flex min-w-0 flex-1 items-center gap-2.5 rounded-sm text-left",
                      )}
                    >
                      <ChevronDown
                        className="text-muted-foreground size-4 shrink-0 transition-transform duration-150 group-data-[state=open]:rotate-180"
                        aria-hidden
                      />
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="truncate font-medium">{c.name}</span>
                        <span className="text-muted-foreground truncate text-sm">
                          {c.planName} · {rangeLabel}
                          {methodSummary ? ` · ${methodSummary}` : ""}
                        </span>
                      </span>
                      {totalMinor !== null && (
                        <span className="shrink-0 font-semibold whitespace-nowrap tabular-nums">
                          {formatMoney(totalMinor, currency)}
                        </span>
                      )}
                    </button>
                  </CollapsibleTrigger>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        setConfirming(`${c.assignmentId}:${c.month}`)
                      }
                    >
                      {c.cashPaidToName ? "Cash received" : "Confirm"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        reject.mutate({
                          assignmentId: c.assignmentId,
                          month: c.month,
                        })
                      }
                    >
                      Reject
                    </Button>
                  </div>
                </div>

                <CollapsibleContent className="border-border border-t px-4 pt-3 pb-4 pl-10">
                  <div className="flex flex-col gap-3">
                    {totalMinor !== null && (
                      <dl className="bg-surface-1 flex max-w-md flex-col gap-1.5 rounded-md p-3 text-sm tabular-nums">
                        {breakdown ? (
                          <>
                            <div className="flex items-center justify-between gap-4">
                              <dt className="text-muted-foreground">
                                {periodsLabel(months, weeks)}
                                {c.confirm.monthlyMinor !== null && (
                                  <>
                                    {" "}
                                    (
                                    {formatMoney(
                                      c.confirm.monthlyMinor,
                                      currency,
                                    )}{" "}
                                    {perPeriodLabel(weeks)})
                                  </>
                                )}
                              </dt>
                              <dd>
                                {formatMoney(breakdown.fullMinor, currency)}
                              </dd>
                            </div>
                            {breakdown.savingMinor > 0 && (
                              <div className="flex items-center justify-between gap-4">
                                <dt className="text-success">
                                  Pay ahead discount
                                </dt>
                                <dd className="text-success">
                                  −{formatMoney(breakdown.savingMinor, currency)}
                                </dd>
                              </div>
                            )}
                            {breakdown.joiningFeeMinor > 0 && (
                              <div className="flex items-center justify-between gap-4">
                                <dt className="text-muted-foreground">
                                  Joining fee (one-time)
                                </dt>
                                <dd>
                                  {formatMoney(
                                    breakdown.joiningFeeMinor,
                                    currency,
                                  )}
                                </dd>
                              </div>
                            )}
                          </>
                        ) : null}
                        <div className="border-border mt-1 flex items-center justify-between gap-4 border-t pt-1.5 font-semibold">
                          <dt>Total</dt>
                          <dd>{formatMoney(totalMinor, currency)}</dd>
                        </div>
                      </dl>
                    )}

                    <div className="flex flex-col gap-1">
                      {methodSummary && (
                        <span className="text-foreground-secondary text-sm">
                          {methodSummary}
                        </span>
                      )}
                      {c.hasProof && (
                        <ProofLink
                          assignmentId={c.assignmentId}
                          month={c.month}
                        />
                      )}
                      {c.note && (
                        <span className="text-muted-foreground text-sm whitespace-pre-wrap">
                          “{c.note}”
                        </span>
                      )}
                      {c.reportedAt && !c.cashPaidOn && (
                        <span className="text-muted-foreground text-xs tabular-nums">
                          Said they paid on{" "}
                          {dateFmt.format(new Date(c.reportedAt))}
                        </span>
                      )}
                    </div>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </li>
          );
        })}
      </ul>
      {rows
        .filter((c) => `${c.assignmentId}:${c.month}` === confirming)
        .map((c) => (
          <ConfirmClaimDialog
            key={confirming}
            claim={c}
            onOpenChange={(open) => !open && setConfirming(null)}
          />
        ))}
    </section>
  );
}

function ProofLink({
  assignmentId,
  month,
}: {
  assignmentId: string;
  month: string;
}) {
  const trpc = useTRPC();
  const open = useMutation(trpc.accessPlan.proofUrl.mutationOptions());
  return (
    <Button
      size="sm"
      variant="outline"
      className="border-primary/40 bg-primary/10 text-primary hover:bg-primary/20 hover:text-primary mt-1 self-start"
      busy={open.isPending}
      onClick={() => {
        const tab = window.open("about:blank", "_blank");
        if (tab) tab.opener = null;
        open.mutate(
          { assignmentId, month },
          {
            onSuccess: ({ url }) => {
              if (tab) tab.location.href = url;
              else window.location.assign(url);
            },
            onError: (e) => {
              tab?.close();
              toast.error(e.message || "Couldn't open the proof. Try again.");
            },
          },
        );
      }}
    >
      <FileText className="size-3.5" aria-hidden />
      View proof
      <ExternalLink className="size-3 opacity-75" aria-hidden />
    </Button>
  );
}

function BookingAccessQueue() {
  const trpc = useTRPC();
  const review = useQuery(
    trpc.accessPlan.bookingsToReview.queryOptions({ limit: 50 }),
  );
  if (review.isPending) return <SkeletonRows rows={2} inList />;
  if (review.isError)
    return (
      <ErrorState
        label="bookings that need attention"
        onRetry={() => void review.refetch()}
      />
    );
  if (review.data.items.length === 0) return null;
  return (
    <section className="flex min-w-0 flex-col gap-4">
      <SectionHeading count={review.data.items.length}>
        Bookings that need attention
      </SectionHeading>
      <p className="text-muted-foreground -mt-2 text-sm">
        These people have booked a class their membership no longer covers.
      </p>
      <ul className={LIST}>
        {review.data.items.map((booking) => (
          <li
            key={booking.participationId}
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
          >
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-foreground text-sm font-medium">
                {booking.name}
              </span>
              <span className="text-muted-foreground text-sm wrap-anywhere tabular-nums">
                {booking.title} · {booking.entityName} ·{" "}
                {dateFmt.format(new Date(booking.startsAt))}
              </span>
              <span className="text-foreground-secondary text-sm">
                {booking.reason === "payment-declined"
                  ? "Payment declined. Owner approval is required."
                  : booking.reason === "suspended"
                    ? "Branch access is paused."
                    : booking.reason === "membership-inactive"
                      ? "Membership is paused or ended."
                      : "No active membership covers this branch."}
              </span>
            </div>
            <div className="flex flex-wrap gap-4">
              <Link
                href={entityHref(
                  booking.entityId,
                  `/class/${booking.classId}?accessPerson=${encodeURIComponent(booking.name)}&accessReason=${booking.reason}`,
                )}
                className={cn(
                  "text-muted-foreground hover:text-foreground inline-flex min-h-11 items-center rounded-sm text-sm underline-offset-4 transition-colors hover:underline motion-reduce:transition-none sm:min-h-8",
                  FOCUS_RING,
                )}
              >
                Open roster
              </Link>
            </div>
          </li>
        ))}
      </ul>
      {review.data.more && (
        <p className="text-muted-foreground text-sm">
          Showing the first 50. Fix these to see the rest.
        </p>
      )}
    </section>
  );
}
