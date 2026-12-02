import { Suspense } from "react";
import { redirect } from "next/navigation";

import { entityHref } from "@matops/domain";

import { PageLoader } from "~/app/_components/mat-loader";
import { MembershipsScreen } from "~/app/_components/memberships-screen";
import { HydrateClient, myEntities, prefetch, trpc } from "~/trpc/server";

const MOVED_TABS: Record<string, string> = {
  "to-check": "/members?tab=requests",
  check: "/members?tab=requests",
  payments: "/members?tab=requests",
  access: "/members?tab=requests",
  months: "/members?tab=members&pay=unpaid",
};

interface Props {
  searchParams: Promise<{ tab?: string | string[] }>;
}

export default function MembershipsPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<PageLoader label="Opening your plans" />}>
      <MembershipsData searchParams={searchParams} />
    </Suspense>
  );
}

async function MembershipsData({ searchParams }: Props) {
  const { canRunOrganization, entities } = await myEntities();
  const { tab } = await searchParams;
  const moved = typeof tab === "string" ? MOVED_TABS[tab] : undefined;
  const first = entities[0];
  if (moved && first) redirect(entityHref(first.id, moved));
  if (canRunOrganization) {
    prefetch(trpc.accessPlan.list.queryOptions());
  }

  return (
    <HydrateClient>
      <MembershipsScreen />
    </HydrateClient>
  );
}
