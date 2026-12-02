"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";

import { Button } from "@matops/ui/button";

import { useAnyBranchTakesPayment, useOrganization } from "./entity";
import { NewPlanDialog, PlansTab } from "./memberships/plans";
import { SetupTab } from "./memberships/setup";
import { PageHeader } from "./page-header";
import { EmptyState } from "./states";
import { Tabs } from "./tabs";

/**
 * The organization's membership plans (ADR 126).
 *
 * It sits outside a branch on purpose: a plan belongs to the owner group and
 * can cover more than one branch, so there is no single branch it could live
 * under. Assigning one to a person happens on
 * that person's member profile inside a branch, which is where an owner already
 * is when they think about it.
 */
type MembershipTab = "plans" | "setup";

export function MembershipsScreen() {
  const { canRunOrganization } = useOrganization();

  if (!canRunOrganization) {
    return (
      <div>
        <EmptyState title="Only the people who run this gym can shape its membership plans.">
          Ask whoever runs the gym.
        </EmptyState>
      </div>
    );
  }
  return <Memberships />;
}

function Memberships() {
  const inUse = useAnyBranchTakesPayment();
  const owner = useOrganization().role === "owner";
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<MembershipTab>(
    searchParams.get("tab") === "setup" && owner ? "setup" : "plans",
  );
  const [adding, setAdding] = useState(false);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Plans"
        action={
          tab === "plans" && (
            <Button size="sm" onClick={() => setAdding(true)}>
              New plan
            </Button>
          )
        }
      />

      {!inUse && tab !== "setup" && (
        <p className="text-muted-foreground text-sm">
          Membership payments are off. Students do not see plans or months, and
          they book without paying.{" "}
          {owner ? (
            <>
              <button
                type="button"
                className="text-foreground underline underline-offset-4"
                onClick={() => setTab("setup")}
              >
                Turn them on in Setup
              </button>{" "}
              when you are ready.
            </>
          ) : (
            "The owner turns them on."
          )}
        </p>
      )}

      <Tabs
        label="Membership views"
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "plans", label: "Plans" },
          ...(owner ? [{ id: "setup" as const, label: "Setup" }] : []),
        ]}
      />

      {tab === "plans" && (
        <PlansTab
          onNewPlan={() => setAdding(true)}
          onOpenSetup={owner ? () => setTab("setup") : undefined}
        />
      )}
      {tab === "setup" && owner && <SetupTab />}

      <NewPlanDialog open={adding} onOpenChange={setAdding} />
    </div>
  );
}
