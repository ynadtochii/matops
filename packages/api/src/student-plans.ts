import type { TenantTx } from "@matops/db";
import {
  accessPlan,
  accessPlanEntity,
  accessPlanPrice,
} from "@matops/db/schema";
import {
  choosablePlans,
  joiningFeeDue,
  localDateISO,
  monthOf,
  rowForMonth,
} from "@matops/domain";

import { enabledPaymentMethods, membershipCalendar } from "./membership-status";
import { planRule } from "./purchase-write";

export async function loadChoosablePlans(
  db: TenantTx,
  entityId: string,
  opts?: { joiningFeeApplies?: boolean },
) {
  const calendar = await membershipCalendar(db);
  const now = new Date();
  const month = monthOf(now, calendar.timeZone);
  const today = localDateISO(now, calendar.timeZone);
  const plans = await db
    .select({
      id: accessPlan.id,
      name: accessPlan.name,
      description: accessPlan.description,
      archivedAt: accessPlan.archivedAt,
      staffOnly: accessPlan.staffOnly,
      discountFromMonths: accessPlan.discountFromMonths,
      discountPercent: accessPlan.discountPercent,
      discountMonthMinor: accessPlan.discountMonthMinor,
      minPeriods: accessPlan.minPeriods,
      joiningFeeMinor: accessPlan.joiningFeeMinor,
      packClasses: accessPlan.packClasses,
      packWeeks: accessPlan.packWeeks,
      onSaleFrom: accessPlan.onSaleFrom,
      onSaleUntil: accessPlan.onSaleUntil,
    })
    .from(accessPlan);
  const coverage = await db
    .select({
      planId: accessPlanEntity.planId,
      entityId: accessPlanEntity.entityId,
    })
    .from(accessPlanEntity);
  const prices = await db
    .select({
      planId: accessPlanPrice.planId,
      effectiveMonth: accessPlanPrice.effectiveMonth,
      priceMinor: accessPlanPrice.priceMinor,
      currency: accessPlanPrice.currency,
      paymentLinkUrl: accessPlanPrice.paymentLinkUrl,
    })
    .from(accessPlanPrice);
  const methods = await enabledPaymentMethods(db);

  const priorConfirmed = opts?.joiningFeeApplies === false;
  const offers = plans.map((p) => {
    const current = rowForMonth(
      prices.filter((row) => row.planId === p.id),
      month,
    );
    const feeApplies = joiningFeeDue(p.joiningFeeMinor, priorConfirmed) > 0;
    return {
      id: p.id,
      name: p.name,
      description: p.description,
      archived: p.archivedAt !== null,
      staffOnly: p.staffOnly,
      entityIds: coverage
        .filter((c) => c.planId === p.id)
        .map((c) => c.entityId),
      amount: current
        ? { priceMinor: current.priceMinor, currency: current.currency }
        : null,
      cardLink:
        p.packClasses === null &&
        !feeApplies &&
        Boolean(current?.paymentLinkUrl),
      waysToPay: methods.filter((m) => !m.offPlanIds.includes(p.id)).length,
      onSaleFrom: p.onSaleFrom,
      onSaleUntil: p.onSaleUntil,
    };
  });
  return choosablePlans(offers, { entityId, today }).map((p) => {
    const plan = plans.find((row) => row.id === p.id);
    const fee = joiningFeeDue(plan?.joiningFeeMinor, priorConfirmed);
    const joiningFeeMinor = fee > 0 ? fee : null;
    return {
      id: p.id,
      name: p.name,
      description: p.description,
      amount: p.amount,
      cardLink: p.cardLink,
      discount: plan ? planRule(plan) : null,
      minPeriods: plan?.minPeriods ?? 1,
      joiningFeeMinor,
      pack:
        plan?.packClasses != null && plan.packWeeks != null
          ? { classes: plan.packClasses, weeks: plan.packWeeks }
          : null,
    };
  });
}
