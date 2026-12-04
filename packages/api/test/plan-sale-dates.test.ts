import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import type { Harness } from "./helpers";
import { harness, rejectionCode } from "./helpers";

const ACAD = "acad_sale_dates";
const OWNER = "u_sale_owner";
const MANAGER = "u_sale_manager";
const STUDENT = "u_sale_student";
const OTHER = "u_sale_other";
const TODAY = "2026-11-03";
const TOMORROW = "2026-11-04";

describe("plan sale dates", () => {
  let h: Harness;
  let planId: string;

  const owner = () => h.as(OWNER, ACAD);
  const manager = () => h.as(MANAGER, ACAD);
  const student = () => h.as(STUDENT, ACAD);
  const offered = async () =>
    (await student().studentPlan.options()).plans.map((p) => p.id);
  const listed = async () =>
    (await manager().accessPlan.list()).find((p) => p.id === planId);

  beforeAll(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-03T12:00:00Z"));
    h = await harness([
      {
        id: ACAD,
        code: "700055",
        members: [
          { userId: OWNER, role: "owner", status: "active" },
          { userId: MANAGER, role: "manager", status: "active" },
          { userId: STUDENT, role: "student", status: "active" },
          { userId: OTHER, role: "student", status: "active" },
        ],
      },
    ]);
    await h.pg.query(
      `UPDATE entity SET membership_enforced_at = now() WHERE id = $1`,
      [ACAD],
    );
    await owner().accessPlan.setPolicy({
      graceDays: 7,
      calendarTimeZone: "UTC",
    });
    planId = (
      await owner().accessPlan.create({
        name: "Winter",
        entityIds: [ACAD],
        priceMinor: 5000,
        currency: "EUR",
      })
    ).id;
    await owner().paymentMethod.save({
      kind: "cash",
      label: "Cash",
      details: "",
      enabled: true,
    });
  });

  afterAll(async () => {
    await h.close();
    vi.useRealTimers();
  });

  it("has no dates at first and is offered as before", async () => {
    expect(await listed()).toMatchObject({
      onSaleFrom: null,
      onSaleUntil: null,
      sale: "on",
    });
    expect(await offered()).toEqual([planId]);
  });

  it("lets only the owner set the dates, start not after end", async () => {
    expect(
      await rejectionCode(
        manager().accessPlan.setSaleDates({
          planId,
          onSaleFrom: TOMORROW,
          onSaleUntil: null,
        }),
      ),
    ).toBe("FORBIDDEN");
    expect(
      await rejectionCode(
        owner().accessPlan.setSaleDates({
          planId,
          onSaleFrom: TOMORROW,
          onSaleUntil: TODAY,
        }),
      ),
    ).toBe("BAD_REQUEST");
    await owner().accessPlan.setSaleDates({
      planId,
      onSaleFrom: TOMORROW,
      onSaleUntil: null,
    });
    expect(await listed()).toMatchObject({
      onSaleFrom: TOMORROW,
      onSaleUntil: null,
      sale: "upcoming",
    });
  });

  it("does not offer a plan before its first day and refuses the choice", async () => {
    expect(await offered()).toEqual([]);
    expect(await rejectionCode(student().studentPlan.choose({ planId }))).toBe(
      "NOT_FOUND",
    );
  });

  it("offers it from its first day", async () => {
    vi.setSystemTime(new Date("2026-11-04T00:30:00Z"));
    expect(await offered()).toEqual([planId]);
    vi.setSystemTime(new Date("2026-11-03T12:00:00Z"));
  });

  it("offers it on its last day and not the day after", async () => {
    await owner().accessPlan.setSaleDates({
      planId,
      onSaleFrom: null,
      onSaleUntil: TODAY,
    });
    expect(await offered()).toEqual([planId]);
    vi.setSystemTime(new Date("2026-11-04T00:30:00Z"));
    expect(await offered()).toEqual([]);
    expect((await listed())?.sale).toBe("ended");
    expect(await rejectionCode(student().studentPlan.choose({ planId }))).toBe(
      "NOT_FOUND",
    );
  });

  it("still lets staff assign a plan that is off sale", async () => {
    const made = await owner().accessPlan.assign({
      userId: OTHER,
      planId,
      startMonth: "2026-11-01",
    });
    expect(made.id).toBeTruthy();
  });

  it("clears both dates", async () => {
    await owner().accessPlan.setSaleDates({
      planId,
      onSaleFrom: null,
      onSaleUntil: null,
    });
    expect(await listed()).toMatchObject({
      onSaleFrom: null,
      onSaleUntil: null,
      sale: "on",
    });
    expect(await offered()).toEqual([planId]);
  });
});
