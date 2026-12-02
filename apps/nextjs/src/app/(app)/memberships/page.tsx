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
  const name = Array.isArray(tab) ? tab[0] : tab;
  const moved =
    name && Object.hasOwn(MOVED_TABS, name) ? MOVED_TABS[name] : undefined;
  const academy = entities[0];
  if (moved && academy) redirect(entityHref(academy.id, moved));
  if (canRunOrganization) {
    prefetch(trpc.accessPlan.list.queryOptions());
  }

  return (
    <HydrateClient>
      <MembershipsScreen />
    </HydrateClient>
  );
}
