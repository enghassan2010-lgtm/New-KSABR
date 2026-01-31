import { describe, expect, it, beforeAll } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { createUser } from "./auth";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

describe("auth.changePassword", () => {
  let testUserId: number;

  beforeAll(async () => {
    // Create a test user
    const result = await createUser({
      username: `testuser_${Date.now()}`,
      password: "oldpass123",
      name: "Test User",
      email: "test@example.com",
      role: "viewer",
    });
    testUserId = result.userId;
  });

  it("allows user to change their password with correct old password", async () => {
    const user: AuthenticatedUser = {
      id: testUserId,
      openId: null,
      username: "testuser",
      password: null,
      name: "Test User",
      email: "test@example.com",
      loginMethod: "password",
      role: "viewer",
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

    const caller = appRouter.createCaller(ctx);

    const result = await caller.auth.changePassword({
      oldPassword: "oldpass123",
      newPassword: "newpass456",
    });

    expect(result.success).toBe(true);
  });

  it("rejects password change with incorrect old password", async () => {
    const user: AuthenticatedUser = {
      id: testUserId,
      openId: null,
      username: "testuser",
      password: null,
      name: "Test User",
      email: "test@example.com",
      loginMethod: "password",
      role: "viewer",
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

    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.auth.changePassword({
        oldPassword: "wrongpassword",
        newPassword: "newpass789",
      })
    ).rejects.toThrow("Current password is incorrect");
  });

  it("rejects password change with short new password", async () => {
    const user: AuthenticatedUser = {
      id: testUserId,
      openId: null,
      username: "testuser",
      password: null,
      name: "Test User",
      email: "test@example.com",
      loginMethod: "password",
      role: "viewer",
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

    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.auth.changePassword({
        oldPassword: "newpass456",
        newPassword: "short",
      })
    ).rejects.toThrow();
  });
});
