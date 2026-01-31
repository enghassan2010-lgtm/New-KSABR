import { describe, expect, it, beforeAll } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { createUser } from "./auth";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAdminContext(): TrpcContext {
  const adminUser: AuthenticatedUser = {
    id: 1,
    openId: null,
    username: "admin",
    password: null,
    name: "Administrator",
    email: "admin@ksabr.com",
    loginMethod: "password",
    role: "admin",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user: adminUser,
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

describe("User Management", () => {
  let testUserId: number;

  beforeAll(async () => {
    // Create a test user for management operations
    const result = await createUser({
      username: `mgmt_test_${Date.now()}`,
      password: "testpass123",
      name: "Management Test User",
      email: "mgmt@example.com",
      role: "viewer",
    });
    testUserId = result.userId;
  });

  it("allows admin to get all users", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const users = await caller.auth.getAllUsers();

    expect(Array.isArray(users)).toBe(true);
    expect(users.length).toBeGreaterThan(0);
    expect(users[0]).toHaveProperty("id");
    expect(users[0]).toHaveProperty("username");
    expect(users[0]).toHaveProperty("role");
  });

  it("allows admin to update user information", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.auth.updateUser({
      userId: testUserId,
      name: "Updated Name",
      email: "updated@example.com",
      role: "admin",
    });

    expect(result.success).toBe(true);
  });

  it("allows admin to delete user", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    // Create a user to delete
    const newUser = await createUser({
      username: `delete_test_${Date.now()}`,
      password: "testpass123",
      name: "Delete Test User",
      role: "viewer",
    });

    const result = await caller.auth.deleteUser({
      userId: newUser.userId,
    });

    expect(result.success).toBe(true);
  });

  it("prevents non-admin from accessing user management", async () => {
    const viewerUser: AuthenticatedUser = {
      id: 999,
      openId: null,
      username: "viewer",
      password: null,
      name: "Viewer User",
      email: "viewer@example.com",
      loginMethod: "password",
      role: "viewer",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    };

    const ctx: TrpcContext = {
      user: viewerUser,
      req: {
        protocol: "https",
        headers: {},
      } as TrpcContext["req"],
      res: {
        clearCookie: () => {},
      } as TrpcContext["res"],
    };

    const caller = appRouter.createCaller(ctx);

    await expect(caller.auth.getAllUsers()).rejects.toThrow("Admin access required");
  });
});
