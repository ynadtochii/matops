import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import type { Harness } from "./helpers";
import { harness, rejectionCode } from "./helpers";

const ACAD = "acad_period_weeks";
const OWNER = "u_period_weeks_owner";
const FIRST = "u_period_weeks_first";
const SECOND = "u_period_weeks_second";

describe("rolling periods of N weeks (ADR 168)", () => {
  let h: Harness;
  let planId: string;

  const owner = () => h.as(OWNER, ACAD);
  const weeksOf = async (assignmentId: string) =>
    (
      await h.pg.query<{ period_weeks: number | null }>(
        `SELECT period_weeks FROM access_assignment WHERE id = $1`,
        [assignmentId],
      )
    ).rows[0]?.period_weeks;

  beforeAll(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-02T12:00:00Z"));
    h = await harness([
      {
        id: ACAD,
        code: "700169",
        members: [
          { userId: OWNER, role: "owner", status: "active" },
          { userId: FIRST, role: "student", status: "active" },
          { userId: SECOND, role: "student", status: "active" },
        ],
      },
    ]);
    await h.pg.query(
      `UPDATE entity SET membership_enforced_at = now() WHERE id = $1`,
      [ACAD],
    );
    planId = (
      await owner().accessPlan.create({
        name: "BJJ",
        entityIds: [ACAD],
        priceMinor: 5000,
        currency: "EUR",
      })
    ).id;
  });

  afterAll(async () => {
    vi.useRealTimers();
    await h.close();
  });

  it("is months before the owner picks", async () => {
    expect((await owner().accessPlan.policy()).periodWeeks).toBeNull();
  });

  it("refuses calendar months with weeks", async () => {
    expect(
      await rejectionCode(
        owner().accessPlan.setPolicy({
          graceDays: 7,
          calendarTimeZone: "UTC",
          periodMode: "monthly",
          periodWeeks: 4,
        }),
      ),
    ).toBe("BAD_REQUEST");
  });

  it("gives a new membership the gym's 4 weeks", async () => {
    await owner().accessPlan.setPolicy({
      graceDays: 7,
      calendarTimeZone: "UTC",
      periodMode: "rolling",
      periodWeeks: 4,
    });
    const { id } = await owner().accessPlan.assign({ userId: FIRST, planId });
    expect(await weeksOf(id)).toBe(4);
    const [view] = await owner().accessPlan.forUser({ userId: FIRST });
    expect(view?.periodWeeks).toBe(4);
    expect(view?.nextPaymentOn).toBe("2026-12-30");
  });

  it("keeps the weeks when a save leaves them out", async () => {
    await owner().accessPlan.setPolicy({
      graceDays: 5,
      calendarTimeZone: "UTC",
    });
    const policy = await owner().accessPlan.policy();
    expect(policy.periodWeeks).toBe(4);
    expect(policy.graceDays).toBe(5);
  });

  it("clears the stored weeks when an old client picks calendar months", async () => {
    await owner().accessPlan.setPolicy({
      graceDays: 7,
      calendarTimeZone: "UTC",
      periodMode: "monthly",
    });
    const policy = await owner().accessPlan.policy();
    expect(policy.periodMode).toBe("monthly");
    expect(policy.periodWeeks).toBeNull();
  });

  it("leaves a running membership on 4 weeks when the gym moves to months", async () => {
    await owner().accessPlan.setPolicy({
      graceDays: 7,
      calendarTimeZone: "UTC",
      periodMode: "rolling",
      periodWeeks: null,
    });
    const [first] = await owner().accessPlan.forUser({ userId: FIRST });
    expect(await weeksOf(first?.id ?? "")).toBe(4);
    const { id } = await owner().accessPlan.assign({ userId: SECOND, planId });
    expect(await weeksOf(id)).toBeNull();
    const [second] = await owner().accessPlan.forUser({ userId: SECOND });
    expect(second?.nextPaymentOn).toBe("2027-01-02");
  });

  it("exports each membership's weeks under a matching header", async () => {
    const started = await owner().dataTransfer.startExport();
    const headers =
      started.datasets.find((d) => d.dataset === "memberships")?.headers ?? [];
    const page = await owner().dataTransfer.exportPage({
      dataset: "memberships",
      exportedAt: "2100-01-01T00:00:00.000Z",
      limit: 500,
    });
    const [first] = await owner().accessPlan.forUser({ userId: FIRST });
    const row = page.rows.find((r) => r[0] === first?.id);
    expect(row).toHaveLength(headers.length);
    expect(row?.[headers.indexOf("period_weeks")]).toBe(4);
  });
});
