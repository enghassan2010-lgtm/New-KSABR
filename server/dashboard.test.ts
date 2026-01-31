import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAdminContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "admin-user",
    email: "admin@example.com",
    name: "Admin User",
    loginMethod: "manus",
    role: "admin",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };

  return ctx;
}

function createViewerContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 2,
    openId: "viewer-user",
    email: "viewer@example.com",
    name: "Viewer User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };

  return ctx;
}

describe("dashboard.update", () => {
  it("allows admin to update dashboard metrics", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.dashboard.update({
      dataDate: "2026-01-26",
      contractNo: "28256708140",
      projectDuration: 549,
      timeElapsed: 171,
      timeRemaining: 378,
      delay: 71,
      delayPercent: "12.93",
      startDate: "2025-08-03",
      originalFinish: "2027-02-02",
      revisedFinish: "2027-04-14",
      plannedProgress: "23.53",
      actualProgress: "17.39",
      variance: "-6.14",
      contractor: "SHADE CORPORATION Ltd",
      pmcm: "IDS - Group (3) - Team (1)",
    });

    expect(result.success).toBe(true);
  });

  it("prevents viewer from updating dashboard metrics", async () => {
    const ctx = createViewerContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.dashboard.update({
        dataDate: "2026-01-26",
        contractNo: "28256708140",
        projectDuration: 549,
        timeElapsed: 171,
        timeRemaining: 378,
        delay: 71,
        delayPercent: "12.93",
        startDate: "2025-08-03",
        originalFinish: "2027-02-02",
        revisedFinish: "2027-04-14",
        plannedProgress: "23.53",
        actualProgress: "17.39",
        variance: "-6.14",
        contractor: "SHADE CORPORATION Ltd",
        pmcm: "IDS - Group (3) - Team (1)",
      })
    ).rejects.toThrow("Admin access required");
  });
});

describe("dashboard.getLatest", () => {
  it("allows any authenticated user to view dashboard", async () => {
    const ctx = createViewerContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.dashboard.getLatest();

    // Result can be null if no data exists yet, which is fine
    expect(result === null || typeof result === "object").toBe(true);
  });
});
