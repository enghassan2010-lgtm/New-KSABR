import { TRPCError } from "@trpc/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { users } from "../drizzle/schema";
import { getDb } from "./db";
import { eq } from "drizzle-orm";
import { SignJWT } from "jose";

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || "fallback-secret-key");

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createUser(data: {
  username: string;
  password: string;
  name: string;
  email?: string;
  role: "admin" | "viewer";
}) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });

  const hashedPassword = await hashPassword(data.password);

  const [result] = await db.insert(users).values({
    username: data.username,
    password: hashedPassword,
    name: data.name,
    email: data.email,
    role: data.role,
    loginMethod: "password",
  });

  return { success: true, userId: Number(result.insertId) };
}

export async function authenticateUser(username: string, password: string) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });

  const [user] = await db.select().from(users).where(eq(users.username, username)).limit(1);

  if (!user || !user.password) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid username or password" });
  }

  const isValid = await verifyPassword(password, user.password);
  if (!isValid) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid username or password" });
  }

  // Check if user account is suspended
  if (user.status === "suspended") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Your account has been suspended. Please contact an administrator." });
  }

  // Check if user account is pending or rejected
  if (user.status === "pending" || user.status === "rejected") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Your account is not approved yet." });
  }

  // Update last signed in
  await db.update(users).set({ lastSignedIn: new Date() }).where(eq(users.id, user.id));

  // Generate JWT token
  const token = await new SignJWT({
    userId: user.id,
    username: user.username,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("7d")
    .sign(JWT_SECRET);

  return {
    user: {
      id: user.id,
      username: user.username,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    token,
  };
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return null;

  const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return user || null;
}

export async function changePassword(userId: number, oldPassword: string, newPassword: string) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });

  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);

  if (!user || !user.password) {
    throw new TRPCError({ code: "NOT_FOUND", message: "User not found" });
  }

  // Verify old password
  const isValid = await verifyPassword(oldPassword, user.password);
  if (!isValid) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Current password is incorrect" });
  }

  // Hash new password
  const hashedPassword = await hashPassword(newPassword);

  // Update password
  await db.update(users).set({ password: hashedPassword }).where(eq(users.id, userId));

  return { success: true };
}

export async function getAllUsers() {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });

  const allUsers = await db.select({
    id: users.id,
    username: users.username,
    name: users.name,
    email: users.email,
    role: users.role,
    status: users.status,
    loginMethod: users.loginMethod,
    createdAt: users.createdAt,
    lastSignedIn: users.lastSignedIn,
  }).from(users);

  return allUsers;
}

export async function updateUser(userId: number, data: {
  name?: string;
  email?: string;
  role?: "admin" | "viewer";
  status?: "pending" | "approved" | "rejected" | "suspended";
}) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });

  await db.update(users).set(data).where(eq(users.id, userId));

  return { success: true };
}

export async function deleteUser(userId: number) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });

  await db.delete(users).where(eq(users.id, userId));

  return { success: true };
}
