"use client";

import type { LucideIcon } from "lucide-react";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Check, Ellipsis, Plus, Users } from "lucide-react";

import type { RouterOutputs } from "@matops/api";
import type { UpfrontRule } from "@matops/domain";
import {
  classLimitLabel,
  discountProblem,
  formatDay,
  formatMoney,
  formatMonth,
  keepUntilDateProblem,
  MAX_CLASSES_PER_PERIOD,
  MAX_PACK_WEEKS,
  MAX_UPFRONT_MONTHS,
  minimumPeriodsLabel,
  nextMonth,
  packLabel,
  periodNoun,
  periodsLabel,
  perPeriodLabel,
  saleDatesLabel,
  upfrontRuleLabel,
  upfrontTotal,
} from "@matops/domain";
import { cn } from "@matops/ui";
import { Badge } from "@matops/ui/badge";
import { Button } from "@matops/ui/button";
import { Callout } from "@matops/ui/callout";
import { Checkbox } from "@matops/ui/checkbox";
import { Dialog, DialogContent, DialogTitle } from "@matops/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@matops/ui/dropdown-menu";
import { FieldError } from "@matops/ui/field";
import { Input } from "@matops/ui/input";
import { Label } from "@matops/ui/label";
import { FOCUS_RING } from "@matops/ui/motion";
import { Select } from "@matops/ui/select";
import { Textarea } from "@matops/ui/textarea";
import { toast } from "@matops/ui/toast";
import {
  CreateAccessPlanSchema,
  SetAccessPlanPriceSchema,
  SetPlanPaymentLinkSchema,
} from "@matops/validators";

import { useTRPC } from "~/trpc/react";
import { useOrganization } from "../entity";
import { METHOD_ICONS } from "../payment-method-icons";
import { ENTER, LIST, stagger, Switch } from "../primitives";
import { SkeletonRows } from "../skeletons";
import { EmptyState, ErrorState } from "../states";

type Plan = RouterOutputs["accessPlan"]["list"][number];

export function PlansTab({
  onNewPlan,
  onOpenSetup,
}: {
  onNewPlan: () => void;
  onOpenSetup?: () => void;
}) {
  const trpc = useTRPC();
  const plans = useQuery(trpc.accessPlan.list.queryOptions());
  const methods = useQuery(trpc.paymentMethod.list.queryOptions());
  const enabled = methods.data?.filter((m) => m.enabled) ?? [];

  return (
    <section
      aria-labelledby="plans-heading"
      className="flex min-w-0 flex-col gap-4"
    >
      <div className="flex flex-col gap-1">
        <h2 id="plans-heading" className="text-md font-semibold">
          What you sell
        </h2>
        <p className="text-muted-foreground text-sm text-pretty">
          For each plan, choose whether students can pick it and which ways to
          pay it takes.
        </p>
      </div>
      {methods.isSuccess && (
        <WaysToPaySummary
          plans={plans.data ?? []}
          methods={enabled}
          onOpenSetup={onOpenSetup}
        />
      )}
      {plans.isPending ? (
        <SkeletonRows rows={3} inList />
      ) : plans.isError ? (
        <ErrorState label="your plans" onRetry={() => void plans.refetch()} />
      ) : plans.data.length === 0 ? (
        <EmptyState
          title="No membership plans yet."
          action={<Button onClick={onNewPlan}>New plan</Button>}
        >
          Make one for each thing you sell: BJJ only, BJJ and gym, gym and
          sauna.
        </EmptyState>
      ) : (
        <ul className={LIST}>
          {plans.data.map((p, i) => (
            <li key={p.id} style={stagger(i)} className={ENTER}>
              <PlanCard plan={p} methods={enabled} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function WaysToPaySummary({
  plans,
  methods,
  onOpenSetup,
}: {
  plans: Plan[];
  methods: Method[];
  onOpenSetup?: () => void;
}) {
  const linked = plans.some(
    (p) => !p.archived && p.priceMinor !== null && p.paymentLinkUrl,
  );
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="text-muted-foreground text-sm">Ways to pay:</span>
        {methods.length === 0 ? (
          <span className="text-muted-foreground text-sm">none on yet</span>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {methods.map((m) => (
              <li key={m.id}>
                <MethodChip
                  icon={METHOD_ICONS[m.kind]}
                  label={m.label}
                  on
                  hint={m.label}
                />
              </li>
            ))}
          </ul>
        )}
        {onOpenSetup && (
          <button
            type="button"
            onClick={onOpenSetup}
            className={cn(
              "text-muted-foreground hover:text-foreground inline-flex min-h-11 items-center gap-1 rounded-sm text-sm sm:min-h-8",
              FOCUS_RING,
            )}
          >
            Add or change in Setup
            <ArrowRight className="size-3.5" aria-hidden />
          </button>
        )}
      </div>
      {methods.length === 0 && !linked && (
        <Callout tone="warning" title="Students can't pay yet">
          {onOpenSetup
            ? "Turn on a way to pay in Setup, or add a card link to a plan."
            : "Ask the owner to turn on a way to pay or add a card link to a plan."}{" "}
          Until then no plan shows to students.
        </Callout>
      )}
    </div>
  );
}

type Method = RouterOutputs["paymentMethod"]["list"][number];

function PlanCard({ plan, methods }: { plan: Plan; methods: Method[] }) {
  const owner = useOrganization().role === "owner";
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const invalidate = () =>
    queryClient.invalidateQueries(trpc.accessPlan.list.pathFilter());
  const archive = useMutation(
    trpc.accessPlan.archive.mutationOptions({
      onSuccess: invalidate,
      onError: (e) => toast.error(e.message),
    }),
  );
  const [editing, setEditing] = useState(false);
  const [pricing, setPricing] = useState(false);
  const [linking, setLinking] = useState(false);
  const [discounting, setDiscounting] = useState(false);
  const priced = plan.priceMinor !== null && plan.currency;
  const methodsOn = methods.filter((m) => !plan.methodsOff.includes(m.id));
  const noWayToPay =
    !plan.archived &&
    priced &&
    !plan.staffOnly &&
    (!plan.paymentLinkUrl || plan.pack || Boolean(plan.joiningFeeMinor)) &&
    methodsOn.length === 0;

  return (
    <div
      className={cn(
        "flex flex-col gap-4 px-4 py-4",
        plan.archived && "opacity-60",
      )}
    >
      {editing && (
        <EditPlanDialog
          plan={plan}
          methods={methods}
          owner={owner}
          onOpenChange={setEditing}
        />
      )}
      <PriceDialog
        plan={plan}
        owner={owner}
        open={pricing}
        onOpenChange={setPricing}
      />
      {linking && <PaymentLinkDialog plan={plan} onOpenChange={setLinking} />}
      {discounting && (
        <DiscountDialog plan={plan} onOpenChange={setDiscounting} />
      )}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h3 className="text-md font-semibold">{plan.name}</h3>
            {priced ? (
              <span className="text-md tabular-nums">
                {formatMoney(plan.priceMinor ?? 0, plan.currency ?? "EUR")}
                <span className="text-muted-foreground text-sm">
                  {" "}
                  {plan.pack
                    ? `for ${packLabel(plan.pack.classes, plan.pack.weeks)}`
                    : perPeriodLabel(plan.periodWeeks)}
                </span>
              </span>
            ) : (
              <span className="text-warning text-sm">No price yet</span>
            )}
            {plan.archived && <Badge>Archived</Badge>}
            {!plan.archived && plan.sale === "upcoming" && plan.onSaleFrom && (
              <Badge tone="info">Starts on {formatDay(plan.onSaleFrom)}</Badge>
            )}
            {!plan.archived && plan.sale === "ended" && (
              <Badge tone="warning">Sale ended</Badge>
            )}
          </div>
          <span className="text-muted-foreground inline-flex items-center gap-1.5 text-sm tabular-nums">
            <Users className="size-3.5" aria-hidden />
            {plan.activeHolders === 1
              ? "1 member"
              : `${plan.activeHolders} members`}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {!plan.archived && plan.gaps.missing > 0 && (
            <Reconcile planId={plan.id} missing={plan.gaps.missing} />
          )}
          {!plan.archived && (owner || priced) && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setEditing(true)}
            >
              Edit
            </Button>
          )}
          {!plan.archived && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setPricing(true)}
            >
              {priced ? "Change price" : "Set price"}
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="icon"
                variant="ghost"
                busy={archive.isPending}
                disabled={archive.isPending}
                aria-label={`More for ${plan.name}`}
              >
                <Ellipsis aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {owner && !plan.archived && priced && !plan.pack && (
                <>
                  <DropdownMenuItem onSelect={() => setDiscounting(true)}>
                    {plan.discount
                      ? "Change pay ahead discount"
                      : "Add pay ahead discount"}
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => setLinking(true)}>
                    {plan.paymentLinkUrl
                      ? "Change card payment link"
                      : "Add card payment link"}
                  </DropdownMenuItem>
                </>
              )}
              <DropdownMenuItem
                onSelect={() =>
                  archive.mutate({ id: plan.id, archived: !plan.archived })
                }
              >
                {plan.archived ? "Restore plan" : "Archive plan"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {!plan.archived && (
        <dl className="grid gap-2.5 text-sm sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-baseline">
          <dt className="text-muted-foreground">Students</dt>
          <dd>
            {!priced
              ? "Add a price so students can choose it"
              : plan.staffOnly
                ? "Hidden. Staff assign it from a student's profile"
                : "Students can choose this plan"}
          </dd>

          <dt className="text-muted-foreground">On sale</dt>
          <dd>{saleDatesLabel(plan)}</dd>

          <dt className="text-muted-foreground">Members keep it until</dt>
          <dd>
            {plan.membersKeepUntil ? formatDay(plan.membersKeepUntil) : "No limit"}
          </dd>

          {priced && (
            <>
              <dt className="text-muted-foreground">Ways to pay</dt>
              <dd className="flex flex-wrap gap-2">
                {!plan.pack && (
                  <MethodChip
                    icon={METHOD_ICONS.card}
                    label="Card"
                    on={Boolean(plan.paymentLinkUrl)}
                    hint={
                      plan.paymentLinkUrl
                        ? "Card payment link is set"
                        : "No card payment link"
                    }
                  />
                )}
                {methods.map((m) => {
                  const on = !plan.methodsOff.includes(m.id);
                  return (
                    <MethodChip
                      key={m.id}
                      icon={METHOD_ICONS[m.kind]}
                      label={m.label}
                      on={on}
                      hint={on ? `${m.label} enabled` : `${m.label} off`}
                    />
                  );
                })}
              </dd>
            </>
          )}

          {plan.pack ? (
            <>
              <dt className="text-muted-foreground">Class pack</dt>
              <dd>
                {packLabel(plan.pack.classes, plan.pack.weeks)} from the day it
                is paid
              </dd>
            </>
          ) : (
            <>
              {priced && (
                <>
                  <dt className="text-muted-foreground">Pay ahead</dt>
                  <dd>
                    {plan.discount
                      ? upfrontRuleLabel(
                          plan.discount,
                          plan.currency ?? "EUR",
                          plan.periodWeeks,
                        )
                      : `Same price for every ${periodNoun(plan.periodWeeks)}`}
                  </dd>

                  <dt className="text-muted-foreground">First payment</dt>
                  <dd>
                    {minimumPeriodsLabel(plan.minPeriods, plan.periodWeeks) ??
                      `Any length, from 1 ${periodNoun(plan.periodWeeks)}`}
                  </dd>

                  <dt className="text-muted-foreground">Joining fee</dt>
                  <dd>
                    {plan.joiningFeeMinor
                      ? `${formatMoney(plan.joiningFeeMinor, plan.currency ?? "EUR")} (new students)`
                      : "None"}
                  </dd>
                </>
              )}

              <dt className="text-muted-foreground">Classes</dt>
              <dd>{classLimitLabel(plan.classesPerPeriod, plan.periodWeeks)}</dd>
            </>
          )}
        </dl>
      )}

      {noWayToPay && (
        <p className="text-warning text-sm">
          Students can&apos;t choose this plan until it has a way to pay.
        </p>
      )}
    </div>
  );
}

function parseMinorAmount(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const parsed = Number(trimmed.replace(",", "."));
  return Number.isFinite(parsed) ? Math.round(parsed * 100) : NaN;
}

function EditPlanDialog({
  plan,
  methods,
  owner,
  onOpenChange,
}: {
  plan: Plan;
  methods: Method[];
  owner: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const priced = plan.priceMinor !== null && plan.currency;
  const currency = plan.currency ?? "EUR";

  const [staffOnly, setStaffOnly] = useState(plan.staffOnly);
  const [saleFrom, setSaleFrom] = useState(plan.onSaleFrom ?? "");
  const [saleUntil, setSaleUntil] = useState(plan.onSaleUntil ?? "");
  const [keepUntil, setKeepUntil] = useState(plan.membersKeepUntil ?? "");
  const [methodsOff, setMethodsOff] = useState<string[]>(plan.methodsOff);
  const [minPeriods, setMinPeriods] = useState(plan.minPeriods);
  const [joiningFee, setJoiningFee] = useState(
    plan.joiningFeeMinor === null
      ? ""
      : (plan.joiningFeeMinor / 100).toFixed(2),
  );
  const [classes, setClasses] = useState(
    plan.classesPerPeriod === null ? "" : String(plan.classesPerPeriod),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setStaffOnlyMut = useMutation(
    trpc.accessPlan.setStaffOnly.mutationOptions(),
  );
  const setSaleDatesMut = useMutation(
    trpc.accessPlan.setSaleDates.mutationOptions(),
  );
  const setKeepUntilMut = useMutation(
    trpc.accessPlan.setKeepUntil.mutationOptions(),
  );
  const setPlanMethodMut = useMutation(
    trpc.accessPlan.setPlanMethod.mutationOptions(),
  );
  const setMinPeriodsMut = useMutation(
    trpc.accessPlan.setMinPeriods.mutationOptions(),
  );
  const setJoiningFeeMut = useMutation(
    trpc.accessPlan.setJoiningFee.mutationOptions(),
  );
  const setClassLimitMut = useMutation(
    trpc.accessPlan.setClassLimit.mutationOptions(),
  );

  const nextSaleFrom = saleFrom || null;
  const nextSaleUntil = saleUntil || null;
  const nextKeepUntil = keepUntil || null;
  const saleValid =
    nextSaleFrom === null ||
    nextSaleUntil === null ||
    nextSaleFrom <= nextSaleUntil;
  const keepProblem = keepUntilDateProblem(
    { onSaleFrom: nextSaleFrom, onSaleUntil: nextSaleUntil },
    nextKeepUntil,
  );

  const parsedJoining = parseMinorAmount(joiningFee);
  const joiningValid =
    parsedJoining === null ||
    (Number.isInteger(parsedJoining) && parsedJoining > 0);

  const parsedClasses = classes.trim() === "" ? null : Number(classes);
  const classesValid =
    parsedClasses === null ||
    (Number.isInteger(parsedClasses) &&
      parsedClasses >= 1 &&
      parsedClasses <= MAX_CLASSES_PER_PERIOD);

  const staffOnlyChanged = Boolean(priced) && staffOnly !== plan.staffOnly;
  const saleDatesChanged =
    owner &&
    (nextSaleFrom !== plan.onSaleFrom || nextSaleUntil !== plan.onSaleUntil);
  const keepUntilChanged = owner && nextKeepUntil !== plan.membersKeepUntil;
  const minPeriodsChanged =
    owner && !plan.pack && Boolean(priced) && minPeriods !== plan.minPeriods;
  const joiningFeeChanged =
    owner &&
    !plan.pack &&
    Boolean(priced) &&
    joiningValid &&
    parsedJoining !== plan.joiningFeeMinor;
  const classesChanged =
    owner &&
    !plan.pack &&
    classesValid &&
    parsedClasses !== plan.classesPerPeriod;
  const methodChanges =
    owner && priced
      ? methods
          .filter(
            (m) =>
              plan.methodsOff.includes(m.id) !== methodsOff.includes(m.id),
          )
          .map((m) => ({ methodId: m.id, on: !methodsOff.includes(m.id) }))
      : [];

  const dirty =
    staffOnlyChanged ||
    saleDatesChanged ||
    keepUntilChanged ||
    minPeriodsChanged ||
    joiningFeeChanged ||
    classesChanged ||
    methodChanges.length > 0;

  const canSubmit =
    dirty && saleValid && !keepProblem && joiningValid && classesValid && !saving;

  const toggleMethod = (id: string) => {
    setMethodsOff((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogTitle>Edit {plan.name}</DialogTitle>
        <form
          className="flex flex-col gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!saleValid) {
              setError("The first day on sale cannot be after the last day.");
              return;
            }
            if (keepProblem) {
              setError(keepProblem);
              return;
            }
            if (!joiningValid) {
              setError("Joining fee must be above 0, or empty for none.");
              return;
            }
            if (!classesValid) {
              setError(
                `Classes per ${periodNoun(plan.periodWeeks)} must be 1 to ${MAX_CLASSES_PER_PERIOD}, or empty for no limit.`,
              );
              return;
            }
            setError(null);
            setSaving(true);
            let wrote = false;
            try {
              if (staffOnlyChanged) {
                await setStaffOnlyMut.mutateAsync({
                  planId: plan.id,
                  staffOnly,
                });
                wrote = true;
              }
              if (saleDatesChanged) {
                await setSaleDatesMut.mutateAsync({
                  planId: plan.id,
                  onSaleFrom: nextSaleFrom,
                  onSaleUntil: nextSaleUntil,
                });
                wrote = true;
              }
              if (keepUntilChanged) {
                await setKeepUntilMut.mutateAsync({
                  planId: plan.id,
                  membersKeepUntil: nextKeepUntil,
                });
                wrote = true;
              }
              for (const change of methodChanges) {
                await setPlanMethodMut.mutateAsync({
                  planId: plan.id,
                  methodId: change.methodId,
                  on: change.on,
                });
                wrote = true;
              }
              if (minPeriodsChanged) {
                await setMinPeriodsMut.mutateAsync({
                  planId: plan.id,
                  minPeriods,
                });
                wrote = true;
              }
              if (joiningFeeChanged) {
                await setJoiningFeeMut.mutateAsync({
                  planId: plan.id,
                  joiningFeeMinor: parsedJoining,
                });
                wrote = true;
              }
              if (classesChanged) {
                await setClassLimitMut.mutateAsync({
                  planId: plan.id,
                  classesPerPeriod: parsedClasses,
                });
                wrote = true;
              }
              toast.success("Plan updated");
              onOpenChange(false);
            } catch (err) {
              setError(
                err instanceof Error ? err.message : "Couldn't save changes.",
              );
            } finally {
              if (wrote) {
                await queryClient.invalidateQueries(
                  trpc.accessPlan.list.pathFilter(),
                );
              }
              setSaving(false);
            }
          }}
        >
          {priced && (
            <div className="flex items-center gap-2.5">
              <Switch
                id={`edit-plan-open-${plan.id}`}
                checked={!staffOnly}
                disabled={saving}
                onCheckedChange={(open) => setStaffOnly(!open)}
              />
              <label
                htmlFor={`edit-plan-open-${plan.id}`}
                className="cursor-pointer text-sm"
              >
                {staffOnly
                  ? "Hidden. Staff assign it from a student's profile"
                  : "Students can choose this plan"}
              </label>
            </div>
          )}

          {owner && (
            <>
              <div className="flex flex-col gap-2">
                <Label htmlFor={`edit-sale-from-${plan.id}`}>On sale</Label>
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    id={`edit-sale-from-${plan.id}`}
                    type="date"
                    className="w-40"
                    aria-label="First day on sale"
                    value={saleFrom}
                    max={saleUntil || undefined}
                    disabled={saving}
                    aria-invalid={!saleValid}
                    onChange={(e) => setSaleFrom(e.target.value)}
                  />
                  <span className="text-muted-foreground text-sm">until</span>
                  <Input
                    type="date"
                    className="w-40"
                    aria-label="Last day on sale"
                    value={saleUntil}
                    min={saleFrom || undefined}
                    disabled={saving}
                    aria-invalid={!saleValid}
                    onChange={(e) => setSaleUntil(e.target.value)}
                  />
                </div>
                {saleValid ? (
                  <span className="text-muted-foreground text-xs">
                    Leave empty for no limit. Both days are included.
                  </span>
                ) : (
                  <FieldError>
                    The first day on sale cannot be after the last day.
                  </FieldError>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor={`edit-keep-until-${plan.id}`}>
                  Members keep it until
                </Label>
                <Input
                  id={`edit-keep-until-${plan.id}`}
                  type="date"
                  className="w-40"
                  value={keepUntil}
                  disabled={saving}
                  aria-invalid={Boolean(keepProblem)}
                  onChange={(e) => setKeepUntil(e.target.value)}
                />
                {keepProblem ? (
                  <FieldError>{keepProblem}</FieldError>
                ) : (
                  <span className="text-muted-foreground text-xs">
                    Leave empty for no limit.
                  </span>
                )}
              </div>

              {priced && methods.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium">Ways to pay</span>
                  <div className="flex flex-wrap gap-2">
                    {methods.map((m) => {
                      const on = !methodsOff.includes(m.id);
                      return (
                        <MethodChip
                          key={m.id}
                          icon={METHOD_ICONS[m.kind]}
                          label={m.label}
                          on={on}
                          pressed={on}
                          hint={
                            on
                              ? `Stop taking ${m.label}`
                              : `Take ${m.label}`
                          }
                          onClick={
                            saving ? undefined : () => toggleMethod(m.id)
                          }
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              {!plan.pack && priced && (
                <>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor={`edit-min-${plan.id}`}>First payment</Label>
                    <Select
                      id={`edit-min-${plan.id}`}
                      value={minPeriods}
                      disabled={saving}
                      onChange={(e) => setMinPeriods(Number(e.target.value))}
                    >
                      {Array.from({ length: MAX_UPFRONT_MONTHS }, (_, i) => (
                        <option key={i + 1} value={i + 1}>
                          {minimumPeriodsLabel(i + 1, plan.periodWeeks) ??
                            `Any length, from 1 ${periodNoun(plan.periodWeeks)}`}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label htmlFor={`edit-joining-${plan.id}`}>
                      Joining fee
                    </Label>
                    <div className="flex items-center gap-2">
                      <Input
                        id={`edit-joining-${plan.id}`}
                        inputMode="decimal"
                        placeholder="None"
                        className="w-28"
                        value={joiningFee}
                        disabled={saving}
                        aria-invalid={!joiningValid}
                        onChange={(e) => setJoiningFee(e.target.value)}
                      />
                      <span className="text-muted-foreground text-sm">
                        {currency}
                      </span>
                    </div>
                    {joiningValid ? (
                      <span className="text-muted-foreground text-xs">
                        One-time fee for students who have never had a
                        membership here. Leave empty for none.
                      </span>
                    ) : (
                      <FieldError>
                        Enter an amount above 0, or leave empty for none.
                      </FieldError>
                    )}
                  </div>
                </>
              )}

              {!plan.pack && (
                <div className="flex flex-col gap-2">
                  <Label htmlFor={`edit-classes-${plan.id}`}>Classes</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id={`edit-classes-${plan.id}`}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={MAX_CLASSES_PER_PERIOD}
                      step={1}
                      placeholder="No limit"
                      className="w-28"
                      value={classes}
                      disabled={saving}
                      aria-invalid={!classesValid}
                      onChange={(e) => setClasses(e.target.value)}
                    />
                    <span className="text-muted-foreground text-sm">
                      per {periodNoun(plan.periodWeeks)}
                    </span>
                  </div>
                  {!classesValid && (
                    <FieldError>
                      Enter a whole number from 1 to {MAX_CLASSES_PER_PERIOD},
                      or leave empty for no limit.
                    </FieldError>
                  )}
                </div>
              )}
            </>
          )}

          {error && <FieldError>{error}</FieldError>}

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" busy={saving} disabled={!canSubmit}>
              Save changes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function useDiscountDraft(initial: UpfrontRule | null) {
  const [from, setFrom] = useState(String(initial?.fromMonths ?? 3));
  const [kind, setKind] = useState<"percent" | "month">(
    initial?.monthMinor != null ? "month" : "percent",
  );
  const [value, setValue] = useState(
    initial?.monthMinor != null
      ? (initial.monthMinor / 100).toFixed(2)
      : String(initial?.percent ?? 10),
  );
  const number = Number(value.replace(",", "."));
  const rule: UpfrontRule | null =
    !value.trim() || !Number.isFinite(number)
      ? null
      : kind === "percent"
        ? {
            fromMonths: Number(from),
            percent: Math.round(number),
            monthMinor: null,
          }
        : {
            fromMonths: Number(from),
            percent: null,
            monthMinor: Math.round(number * 100),
          };
  return { from, setFrom, kind, setKind, value, setValue, rule };
}

type DiscountDraft = ReturnType<typeof useDiscountDraft>;

function discountError(
  draft: DiscountDraft,
  monthly: number | null,
  currency: string,
  weeks: number | null,
): string | null {
  const problem = draft.rule
    ? discountProblem(draft.rule, monthly)
    : "pick_one";
  if (!problem) return null;
  const noun = periodNoun(weeks);
  return problem === "no_saving" && monthly !== null
    ? `The price per ${noun} must be lower than ${formatMoney(monthly, currency)}.`
    : `Use 2 to ${MAX_UPFRONT_MONTHS} ${noun}s, and a percent from 1 to 90 or a price per ${noun}.`;
}

function DiscountFields({
  idPrefix,
  draft,
  monthly,
  currency,
  weeks,
}: {
  idPrefix: string;
  draft: DiscountDraft;
  monthly: number | null;
  currency: string;
  weeks: number | null;
}) {
  const noun = periodNoun(weeks);
  const { rule } = draft;
  const example =
    rule && monthly !== null && !discountProblem(rule, monthly)
      ? upfrontTotal(monthly, rule, rule.fromMonths)
      : null;
  return (
    <>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${idPrefix}-from`}>Discount starts from</Label>
        <div className="flex items-center gap-2">
          <Input
            id={`${idPrefix}-from`}
            inputMode="numeric"
            className="w-20"
            value={draft.from}
            onChange={(e) => draft.setFrom(e.target.value)}
          />
          <span className="text-sm">{noun}s</span>
        </div>
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Discount</legend>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["percent", "Percent off"],
              ["month", `Price per ${noun}`],
            ] as const
          ).map(([id, label]) => (
            <Button
              key={id}
              type="button"
              size="sm"
              variant={draft.kind === id ? "primary" : "outline"}
              aria-pressed={draft.kind === id}
              onClick={() => {
                draft.setKind(id);
                draft.setValue("");
              }}
            >
              {label}
            </Button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Input
            aria-label={
              draft.kind === "percent" ? "Percent off" : `Price per ${noun}`
            }
            inputMode="decimal"
            className="w-28"
            value={draft.value}
            placeholder={draft.kind === "percent" ? "10" : "45.00"}
            onChange={(e) => draft.setValue(e.target.value)}
          />
          <span className="text-sm">
            {draft.kind === "percent"
              ? "% off"
              : `${currency} ${perPeriodLabel(weeks)}`}
          </span>
        </div>
      </fieldset>
      {example && rule && (
        <p className="bg-surface-1 rounded-md p-3 text-sm">
          {periodsLabel(rule.fromMonths, weeks)} cost{" "}
          <span className="font-semibold tabular-nums">
            {formatMoney(example.totalMinor, currency)}
          </span>{" "}
          instead of {formatMoney(example.fullMinor, currency)}. Students save{" "}
          {formatMoney(example.savingMinor, currency)}.
        </p>
      )}
    </>
  );
}

function DiscountDialog({
  plan,
  onOpenChange,
}: {
  plan: Plan;
  onOpenChange: (open: boolean) => void;
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const currency = plan.currency ?? "EUR";
  const monthly = plan.priceMinor ?? 0;
  const draft = useDiscountDraft(plan.discount);
  const [error, setError] = useState<string | null>(null);
  const done = async (message: string) => {
    await queryClient.invalidateQueries(trpc.accessPlan.list.pathFilter());
    toast.success(message);
    onOpenChange(false);
  };
  const save = useMutation(
    trpc.accessPlan.setDiscount.mutationOptions({
      onSuccess: (_, input) =>
        done(input.rule ? "Discount saved" : "Discount removed"),
      onError: (e) => toast.error(e.message || "Couldn't save that."),
    }),
  );

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>Pay ahead for {plan.name}</DialogTitle>
        <p className="text-muted-foreground text-sm">
          Students and staff can pay up to {MAX_UPFRONT_MONTHS}{" "}
          {periodNoun(plan.periodWeeks)}s at once. From the number of{" "}
          {periodNoun(plan.periodWeeks)}s you set, each{" "}
          {periodNoun(plan.periodWeeks)} costs less.
        </p>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const problem = discountError(
              draft,
              monthly,
              currency,
              plan.periodWeeks,
            );
            setError(problem);
            if (problem || !draft.rule) return;
            save.mutate({ planId: plan.id, rule: draft.rule });
          }}
        >
          <DiscountFields
            idPrefix={`discount-${plan.id}`}
            draft={draft}
            monthly={monthly}
            currency={currency}
            weeks={plan.periodWeeks}
          />
          {error && <FieldError>{error}</FieldError>}
          <div className="flex flex-wrap justify-end gap-2">
            {plan.discount && (
              <Button
                type="button"
                variant="outline"
                className="sm:mr-auto"
                disabled={save.isPending}
                onClick={() => save.mutate({ planId: plan.id, rule: null })}
              >
                Remove discount
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" busy={save.isPending}>
              Save
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function MethodChip({
  icon: Icon,
  label,
  on,
  pressed,
  busy,
  hint,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  on: boolean;
  pressed?: boolean;
  busy?: boolean;
  hint: string;
  onClick?: () => void;
}) {
  const look = cn(
    "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors motion-reduce:transition-none",
    on
      ? "border-border-strong bg-surface-2 text-foreground"
      : "border-border text-muted-foreground border-dashed",
  );
  const body = (
    <>
      <Icon className="size-3.5" aria-hidden />
      <span className={cn(!on && "line-through")}>{label}</span>
      {on ? (
        <Check className="text-success size-3.5" aria-hidden />
      ) : (
        <Plus className="size-3.5" aria-hidden />
      )}
    </>
  );
  if (!onClick) {
    return (
      <span className={look}>
        {body}
        <span className="sr-only">{on ? "(on)" : "(off)"}</span>
      </span>
    );
  }
  return (
    <button
      type="button"
      title={hint}
      aria-label={pressed === undefined ? hint : label}
      aria-pressed={pressed}
      disabled={busy}
      onClick={onClick}
      className={cn(
        look,
        FOCUS_RING,
        "hover:bg-hover min-h-11 disabled:opacity-60 sm:min-h-8",
      )}
    >
      {body}
    </button>
  );
}

/**
 * Price a plan that has one, or one made with "price it later" (ADR 127).
 *
 * A change starts from a month nobody has been billed for, so the default is
 * next month and the server refuses anything earlier. The one exception is a
 * plan that has never had a price: its first one may start this month, because
 * no member has been asked for an amount on it yet.
 */
function PriceDialog({
  plan,
  owner,
  open,
  onOpenChange,
}: {
  plan: Plan;
  owner: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const board = useQuery(trpc.accessPlan.monthBoard.queryOptions());
  const unpriced = plan.priceMinor === null;
  const earliest = board.data
    ? unpriced
      ? board.data.month
      : nextMonth(board.data.month)
    : null;

  const [amount, setAmount] = useState(
    plan.priceMinor === null ? "" : (plan.priceMinor / 100).toFixed(2),
  );
  const [currency, setCurrency] = useState(plan.currency ?? "EUR");
  const [link, setLink] = useState("");
  const [error, setError] = useState<string | null>(null);

  const save = useMutation(
    trpc.accessPlan.setPrice.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries(trpc.accessPlan.list.pathFilter());
        setError(null);
        onOpenChange(false);
        toast.success("Price saved");
      },
      onError: (e) =>
        toast.error(e.message || "Couldn't save that price. Try again."),
    }),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>{plan.name}</DialogTitle>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!earliest) return;
            const parsed = SetAccessPlanPriceSchema.safeParse({
              id: plan.id,
              priceMinor: Math.round(parseFloat(amount.trim()) * 100),
              currency,
              effectiveMonth: earliest,
              paymentLinkUrl: link.trim() === "" ? undefined : link,
            });
            if (!parsed.success) {
              setError(
                parsed.error.issues.some((i) => i.path[0] === "paymentLinkUrl")
                  ? "Paste a Stripe payment link that starts with https://buy.stripe.com/"
                  : "Give the price as a number, like 45 or 45.50.",
              );
              return;
            }
            setError(null);
            save.mutate(parsed.data);
          }}
        >
          <p className="text-muted-foreground text-sm">
            {earliest
              ? `Applies from ${formatMonth(earliest, board.data?.timeZone ?? "UTC")}. Earlier months keep the amount members were already asked for.`
              : "Reading your gym's calendar…"}
          </p>
          <div className="flex gap-2">
            <div className="flex flex-1 flex-col gap-2">
              <Label htmlFor={`price-${plan.id}`}>A month</Label>
              <Input
                id={`price-${plan.id}`}
                inputMode="decimal"
                value={amount}
                placeholder="45"
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div className="flex w-28 flex-col gap-2">
              <Label htmlFor={`currency-${plan.id}`}>Currency</Label>
              <Input
                id={`currency-${plan.id}`}
                maxLength={3}
                value={currency}
                onChange={(e) => setCurrency(e.target.value.toUpperCase())}
              />
            </div>
          </div>
          {owner && (
            <div className="flex flex-col gap-2">
              <Label htmlFor={`price-link-${plan.id}`}>
                Stripe payment link for this price (optional)
              </Label>
              {plan.paymentLinkUrl && (
                <p className="text-muted-foreground text-sm">
                  This plan's payment link charges the current price. Add a new
                  link with the new amount, or Pay by card disappears when the
                  new price starts.
                </p>
              )}
              <Input
                id={`price-link-${plan.id}`}
                type="url"
                value={link}
                placeholder="https://buy.stripe.com/…"
                onChange={(e) => setLink(e.target.value)}
              />
            </div>
          )}
          {plan.discount?.monthMinor != null &&
            Math.round(parseFloat(amount.trim()) * 100) <=
              plan.discount.monthMinor && (
              <p className="text-warning text-sm">
                Pay ahead costs{" "}
                {formatMoney(plan.discount.monthMinor, currency)}{" "}
                {perPeriodLabel(plan.periodWeeks)}, which is not lower than this
                price. Students then pay the normal price. Change the discount
                too.
              </p>
            )}
          {error && <FieldError>{error}</FieldError>}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              busy={save.isPending}
              disabled={save.isPending || !earliest}
            >
              Save price
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/**
 * The gym's own Stripe Payment Link for the price members pay this month
 * (ADR 156). Payments land in the gym's Stripe account, and staff still confirm
 * the month with Mark paid.
 */
function PaymentLinkDialog({
  plan,
  onOpenChange,
}: {
  plan: Plan;
  onOpenChange: (open: boolean) => void;
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const [link, setLink] = useState(plan.paymentLinkUrl ?? "");
  const [error, setError] = useState<string | null>(null);
  const save = useMutation(
    trpc.accessPlan.setPaymentLink.mutationOptions({
      onSuccess: async (_, input) => {
        await queryClient.invalidateQueries(trpc.accessPlan.pathFilter());
        onOpenChange(false);
        toast.success(
          input.paymentLinkUrl ? "Payment link saved" : "Payment link removed",
        );
      },
      onError: (e) =>
        toast.error(e.message || "Couldn't save that link. Try again."),
    }),
  );
  const submit = (value: string | null) => {
    const parsed = SetPlanPaymentLinkSchema.safeParse({
      planId: plan.id,
      paymentLinkUrl: value,
    });
    if (!parsed.success) {
      setError(
        "Paste a Stripe payment link that starts with https://buy.stripe.com/",
      );
      return;
    }
    setError(null);
    save.mutate(parsed.data);
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>Payment link for {plan.name}</DialogTitle>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit(link.trim() === "" ? null : link);
          }}
        >
          <ol className="text-muted-foreground flex list-decimal flex-col gap-1 pl-5 text-sm">
            <li>
              In Stripe, create a Payment Link with a one-time price of{" "}
              <strong className="text-foreground">
                {plan.currentAmount
                  ? formatMoney(
                      plan.currentAmount.priceMinor,
                      plan.currentAmount.currency,
                    )
                  : "this month's price"}
              </strong>
              . The amount must match exactly, or payments wait for you to check
              them.
            </li>
            <li>Copy the link Stripe gives you and paste it below.</li>
          </ol>
          <Button size="sm" variant="outline" className="self-start" asChild>
            <a
              href="https://dashboard.stripe.com/payment-links/create"
              target="_blank"
              rel="noopener noreferrer"
            >
              Open Stripe Payment Links
            </a>
          </Button>
          <p className="text-muted-foreground text-sm">
            Students then see Pay by card for this month, and the money goes to
            your Stripe account. With card payments set up in Setup, a paid
            month is marked paid on its own; otherwise confirm it with Mark
            paid.
          </p>
          <div className="flex flex-col gap-2">
            <Label htmlFor={`link-${plan.id}`}>Stripe payment link</Label>
            <Input
              id={`link-${plan.id}`}
              type="url"
              value={link}
              placeholder="https://buy.stripe.com/…"
              onChange={(e) => setLink(e.target.value)}
            />
          </div>
          {error && <FieldError>{error}</FieldError>}
          <div className="flex flex-wrap justify-end gap-2">
            {plan.paymentLinkUrl && (
              <Button
                type="button"
                variant="outline"
                disabled={save.isPending}
                onClick={() => submit(null)}
              >
                Remove link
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
              busy={save.isPending}
              disabled={save.isPending}
            >
              Save link
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function NewPlanDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { entities, role } = useOrganization();
  const owner = role === "owner";
  const weeks =
    useQuery(trpc.accessPlan.policy.queryOptions()).data?.periodWeeks ?? null;
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState("EUR");
  const [joiningFee, setJoiningFee] = useState("");
  const [discounted, setDiscounted] = useState(false);
  const [isPack, setIsPack] = useState(false);
  const [packClasses, setPackClasses] = useState("10");
  const [packWeeks, setPackWeeks] = useState("12");
  const draft = useDiscountDraft(null);
  const [error, setError] = useState<string | null>(null);
  const [discountProblemText, setDiscountProblemText] = useState<string | null>(
    null,
  );
  const typedPrice = price.trim();
  const monthly =
    typedPrice === "" || !Number.isFinite(parseFloat(typedPrice))
      ? null
      : Math.round(parseFloat(typedPrice) * 100);

  const create = useMutation(
    trpc.accessPlan.create.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries(trpc.accessPlan.list.pathFilter());
        setName("");
        setDescription("");
        setPrice("");
        setJoiningFee("");
        setDiscounted(false);
        setIsPack(false);
        setError(null);
        setDiscountProblemText(null);
        onOpenChange(false);
      },
      onError: (e) =>
        toast.error(e.message || "Couldn't add that plan. Try again."),
    }),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>New membership plan</DialogTitle>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            // A blank price is "not priced yet", not zero: the two fields go
            // together or not at all, which is what the schema and the column
            // both say (ADR 128).
            const typed = price.trim();
            const pack = owner && isPack;
            const withDiscount =
              owner && !pack && discounted && monthly !== null;
            const problem = withDiscount
              ? discountError(draft, monthly, currency, weeks)
              : null;
            setDiscountProblemText(problem);
            if (problem) return;
            const parsedJoining =
              owner && !pack ? parseMinorAmount(joiningFee) : null;
            const joiningFeeMinor =
              parsedJoining !== null ? parsedJoining : undefined;
            const parsed = CreateAccessPlanSchema.safeParse({
              name,
              description,
              entityIds: entities.map((e) => e.id),
              priceMinor:
                typed === "" ? undefined : Math.round(parseFloat(typed) * 100),
              currency: typed === "" ? undefined : currency,
              discount: withDiscount && draft.rule ? draft.rule : undefined,
              joiningFeeMinor,
              pack: pack
                ? { classes: Number(packClasses), weeks: Number(packWeeks) }
                : undefined,
            });
            if (!parsed.success) {
              setError(
                pack && parsed.error.issues.some((i) => i.path[0] === "pack")
                  ? `Give the pack 1 to ${MAX_CLASSES_PER_PERIOD} classes and 1 to ${MAX_PACK_WEEKS} weeks.`
                  : typed === ""
                    ? "Give the plan a name of 1-80 characters."
                    : "Check the name, and give the price as a number.",
              );
              return;
            }
            setError(null);
            create.mutate(parsed.data);
          }}
        >
          <div className="flex flex-col gap-2">
            <Label htmlFor="plan-name">Name</Label>
            <Input
              id="plan-name"
              value={name}
              autoFocus
              placeholder="BJJ + Gym"
              aria-invalid={error ? true : undefined}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
            />
            {error && <FieldError id="plan-name-error">{error}</FieldError>}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="plan-description">Description</Label>
            <Textarea
              id="plan-description"
              rows={2}
              maxLength={500}
              value={description}
              placeholder="What it covers, in your own words. Optional."
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          {owner && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="plan-kind">Type</Label>
              <Select
                id="plan-kind"
                value={isPack ? "pack" : "period"}
                onChange={(e) => setIsPack(e.target.value === "pack")}
              >
                <option value="period">Membership, paid each period</option>
                <option value="pack">Class pack, paid once</option>
              </Select>
            </div>
          )}
          {owner && isPack && (
            <div className="flex gap-3">
              <div className="flex flex-1 flex-col gap-2">
                <Label htmlFor="plan-pack-classes">Classes</Label>
                <Input
                  id="plan-pack-classes"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={MAX_CLASSES_PER_PERIOD}
                  step={1}
                  value={packClasses}
                  onChange={(e) => {
                    setPackClasses(e.target.value);
                    setError(null);
                  }}
                />
              </div>
              <div className="flex flex-1 flex-col gap-2">
                <Label htmlFor="plan-pack-weeks">Valid for weeks</Label>
                <Input
                  id="plan-pack-weeks"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={MAX_PACK_WEEKS}
                  step={1}
                  value={packWeeks}
                  onChange={(e) => {
                    setPackWeeks(e.target.value);
                    setError(null);
                  }}
                />
              </div>
            </div>
          )}
          <div className="flex gap-3">
            <div className="flex flex-1 flex-col gap-2">
              <Label htmlFor="plan-price">
                {owner && isPack
                  ? "Price for the pack"
                  : `Price ${perPeriodLabel(weeks)}`}
              </Label>
              <Input
                id="plan-price"
                value={price}
                inputMode="decimal"
                placeholder="Leave empty to price it later"
                onChange={(e) => {
                  setPrice(e.target.value);
                  setError(null);
                }}
              />
            </div>
            <div className="flex w-28 flex-col gap-2">
              <Label htmlFor="plan-currency">Currency</Label>
              <Input
                id="plan-currency"
                value={currency}
                maxLength={3}
                onChange={(e) => {
                  setCurrency(e.target.value.toUpperCase());
                  setError(null);
                }}
              />
            </div>
          </div>
          {owner && !isPack && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="plan-joining-fee">
                Joining fee{" "}
                <span className="text-muted-foreground font-normal">
                  (optional, new students only)
                </span>
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id="plan-joining-fee"
                  value={joiningFee}
                  inputMode="decimal"
                  className="w-36"
                  placeholder="None"
                  disabled={monthly === null}
                  onChange={(e) => {
                    setJoiningFee(e.target.value);
                    setError(null);
                  }}
                />
                <span className="text-muted-foreground text-sm">
                  {currency}
                </span>
              </div>
            </div>
          )}
          {owner && !isPack && (
            <div className="border-border flex flex-col gap-4 border-t pt-4">
              <label className="flex items-start gap-2 text-sm">
                <Checkbox
                  className="mt-0.5"
                  checked={discounted}
                  disabled={monthly === null}
                  onCheckedChange={(checked) => setDiscounted(checked === true)}
                />
                <span className="flex flex-col gap-0.5">
                  <span className="font-medium">
                    Cheaper when paying several {periodNoun(weeks)}s
                  </span>
                  <span className="text-muted-foreground">
                    {monthly === null
                      ? "Add a price first."
                      : "Optional. You can add or change it later on the plan."}
                  </span>
                </span>
              </label>
              {discounted && monthly !== null && (
                <DiscountFields
                  idPrefix="new-plan-discount"
                  draft={draft}
                  monthly={monthly}
                  currency={currency}
                  weeks={weeks}
                />
              )}
              {discounted && discountProblemText && (
                <FieldError>{discountProblemText}</FieldError>
              )}
            </div>
          )}
          <div className="flex justify-end">
            <Button
              type="submit"
              busy={create.isPending}
              disabled={create.isPending}
            >
              Add plan
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Finish coverage work a save could not (spec FP8, ADR 129).
 *
 * Adding a branch to a plan now enrols its holders in the same call, so this is
 * a retry rather than a step. It appears only while `gaps.missing` says
 * somebody on the plan still has no membership at a branch it covers.
 *
 * Safe to press again: the run reads the state each time and writes only what
 * is absent, so a second press does nothing and a press after a failure
 * finishes the job.
 */
function Reconcile({ planId, missing }: { planId: string; missing: number }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();

  const run = useMutation(
    trpc.accessPlan.reconcile.mutationOptions({
      onSuccess: async (result) => {
        await queryClient.invalidateQueries();
        if (result.failed.length > 0) {
          toast.error(
            `Couldn't update ${result.failed
              .map((f) => f.name)
              .join(", ")}. Try again.`,
          );
          return;
        }
        toast.success(
          result.enrolled.length === 1
            ? "1 person enrolled at a branch they were missing"
            : `${result.enrolled.length} people enrolled at branches they were missing`,
        );
      },
      onError: (e) =>
        toast.error(e.message || "Couldn't finish it. Try again."),
    }),
  );

  return (
    <Button
      size="sm"
      variant="outline"
      busy={run.isPending}
      onClick={() => run.mutate({ id: planId })}
    >
      {missing === 1 ? "Finish 1 enrolment" : `Finish ${missing} enrolments`}
    </Button>
  );
}
