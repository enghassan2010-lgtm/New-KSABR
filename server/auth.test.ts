import { describe, expect, it, beforeAll } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { createUser } from "./auth";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createPublicContext(): TrpcContext {
  const ctx: TrpcContext = {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
      cookie: () => {},
    } as TrpcContext["res"],
  };

  return ctx;
}

describe("auth.login", () => {
  beforeAll(async () => {
    // Ensure test user exists
    try {
      await createUser({
        username: "testuser",
        password: "testpass123",
        name: "Test User",
        email: "test@example.com",
        role: "viewer",
      });
    } catch (err) {
      // User might already exist, that's okay
    }
  });

  it("allows login with correct credentials", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.auth.login({
      username: "admin",
      password: "admin123",
    });

    expect(result.success).toBe(true);
    expect(result.user.username).toBe("admin");
    expect(result.user.role).toBe("admin");
  });

  it("rejects login with incorrect password", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.auth.login({
        username: "admin",
        password: "wrongpassword",
      })
    ).rejects.toThrow("Invalid username or password");
  });

  it("rejects login with non-existent username", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.auth.login({
        username: "nonexistent",
        password: "anypassword",
      })
    ).rejects.toThrow("Invalid username or password");
  });
});

describe("auth.register", () => {
  it("allows admin to create new users", async () => {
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

    const caller = appRouter.createCaller(ctx);

    const result = await caller.auth.register({
      username: `newuser_${Date.now()}`,
      password: "newpass123",
      name: "New User",
      email: "new@example.com",
      role: "viewer",
    });

    expect(result.success).toBe(true);
    expect(result.userId).toBeGreaterThan(0);
  });
});
