"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  addDays,
  formatDay,
  localDateISO,
  paymentDayLabel,
  paysLabel,
} from "@matops/domain";
import { Button } from "@matops/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@matops/ui/dialog";
import { FieldError } from "@matops/ui/field";
import { Input } from "@matops/ui/input";
import { Label } from "@matops/ui/label";
import { Select } from "@matops/ui/select";
import { Textarea } from "@matops/ui/textarea";
import { toast } from "@matops/ui/toast";

import { useTRPC } from "~/trpc/react";
import { useEntity } from "./entity";

const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);

function ReasonField({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>
        Reason{" "}
        <span className="text-muted-foreground font-normal">(optional)</span>
      </Label>
      <Textarea
        id={id}
        rows={2}
        maxLength={500}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

const reasonOf = (reason: string) =>
  reason.trim() ? { reason: reason.trim() } : {};

export function PaymentDateDialog({
  held,
  onOpenChange,
}: {
  held: {
    id: string;
    planName: string;
    month: string;
    nextPaymentOn: string;
    paymentDateFrom: string;
    periodWeeks: number | null;
  };
  onOpenChange: (open: boolean) => void;
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const [date, setDate] = useState(held.nextPaymentOn);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const change = useMutation(
    trpc.accessPlan.changePaymentDate.mutationOptions({
      onSuccess: async (done) => {
        await queryClient.invalidateQueries(trpc.accessPlan.pathFilter());
        toast.success(
          held.periodWeeks
            ? `They now pay ${paysLabel(done.paymentDayLabel, held.periodWeeks)} from ${formatDay(done.nextPaymentOn)}`
            : `They now pay on ${done.paymentDayLabel}`,
        );
        onOpenChange(false);
      },
      onError: (e) => setError(e.message || "Couldn't change the date."),
    }),
  );
  const valid = isDate(date) && date >= held.paymentDateFrom;

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>Change payment date for {held.planName}</DialogTitle>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid) {
              setError(
                `Pick ${formatDay(held.paymentDateFrom)} or a later date.`,
              );
              return;
            }
            setError(null);
            change.mutate({
              assignmentId: held.id,
              nextPaymentOn: date,
              ...reasonOf(reason),
            });
          }}
        >
          <div className="flex flex-col gap-2">
            <Label htmlFor="next-payment-on">Next payment</Label>
            <Input
              id="next-payment-on"
              type="date"
              className="w-44"
              value={date}
              min={held.paymentDateFrom}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          {valid && (
            <p className="bg-surface-1 rounded-md p-3 text-sm">
              This period runs {formatDay(held.month)} to{" "}
              {formatDay(addDays(date, -1))}. From {formatDay(date)} they pay{" "}
              {paysLabel(paymentDayLabel(date), held.periodWeeks)}.
            </p>
          )}
          <ReasonField
            id="next-payment-reason"
            value={reason}
            onChange={setReason}
          />
          {error && <FieldError>{error}</FieldError>}
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" busy={change.isPending}>
              Change date
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DueDateDialog({
  held,
  onOpenChange,
}: {
  held: {
    id: string;
    planName: string;
    periods: readonly {
      month: string;
      label: string;
      deadlineOn: string;
      deadlineMoved: boolean;
      paid: boolean;
    }[];
  };
  onOpenChange: (open: boolean) => void;
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const [month, setMonth] = useState(held.periods[0]?.month ?? "");
  const period = held.periods.find((p) => p.month === month);
  const [date, setDate] = useState(period?.deadlineOn ?? "");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const save = useMutation(
    trpc.accessPlan.setDueDate.mutationOptions({
      onSuccess: async (done) => {
        await queryClient.invalidateQueries(trpc.accessPlan.pathFilter());
        toast.success(`Booking now stops on ${done.deadlineLabel}`);
        onOpenChange(false);
      },
      onError: (e) => setError(e.message || "Couldn't change the date."),
    }),
  );
  const submit = (stopsOn: string | null) => {
    setError(null);
    save.mutate({
      assignmentId: held.id,
      month,
      stopsOn,
      ...reasonOf(reason),
    });
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>Change due date for {held.planName}</DialogTitle>
        <p className="text-muted-foreground text-sm">
          If the period is unpaid, booking stops at the start of this day. For a
          paid period, the date counts only if the payment is undone.
        </p>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!period || !isDate(date)) {
              setError("Pick a date.");
              return;
            }
            submit(date);
          }}
        >
          <div className="flex flex-col gap-2">
            <Label htmlFor="due-period">Period</Label>
            <Select
              id="due-period"
              value={month}
              onChange={(e) => {
                const next = held.periods.find(
                  (p) => p.month === e.target.value,
                );
                setMonth(e.target.value);
                if (next) setDate(next.deadlineOn);
              }}
            >
              {held.periods.map((p) => (
                <option key={p.month} value={p.month}>
                  {p.paid ? `${p.label} (paid)` : p.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="stops-on">Booking stops on</Label>
            <Input
              id="stops-on"
              type="date"
              className="w-44"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <ReasonField
            id="stops-on-reason"
            value={reason}
            onChange={setReason}
          />
          {error && <FieldError>{error}</FieldError>}
          <div className="flex flex-wrap justify-end gap-2">
            {period?.deadlineMoved && (
              <Button
                type="button"
                variant="outline"
                busy={save.isPending && save.variables.stopsOn === null}
                onClick={() => submit(null)}
              >
                Reset to usual date
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              busy={save.isPending && save.variables.stopsOn !== null}
            >
              Save date
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function changeText(
  event: string,
  deadline: Date | null,
  timeZone: string,
): string {
  switch (event) {
    case "payment_date_changed":
      return "changed the payment date";
    case "due_date_changed":
      return deadline
        ? `changed the due date to ${formatDay(localDateISO(deadline, timeZone))}`
        : "changed the due date";
    case "due_date_reset":
      return "reset the due date";
    default:
      return "adjusted a payment";
  }
}

export function DateChanges({ assignmentId }: { assignmentId: string }) {
  const trpc = useTRPC();
  const timeZone = useEntity().timeZone ?? "UTC";
  const history = useQuery(
    trpc.accessPlan.dateHistory.queryOptions({ assignmentId }),
  );
  if (!history.data?.length) return null;

  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-medium">Date changes</span>
      <ul className="text-muted-foreground flex flex-col gap-1 text-xs">
        {history.data.map((c) => (
          <li key={c.id}>
            {formatDay(localDateISO(c.createdAt, timeZone))} ·{" "}
            {c.actorName ?? "Someone"} ·{" "}
            {changeText(c.event, c.deadline, timeZone)}
            {c.reason ? ` · ${c.reason}` : ""}
          </li>
        ))}
      </ul>
    </div>
  );
}
