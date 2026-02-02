var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// server/telegram.ts
var telegram_exports = {};
__export(telegram_exports, {
  notifyNewRegistrationRequest: () => notifyNewRegistrationRequest,
  notifyRegistrationApproved: () => notifyRegistrationApproved
});
async function notifyNewRegistrationRequest(data) {
  try {
    const message = `
\u{1F514} <b>New User Registration Request</b>

\u{1F464} <b>Name:</b> ${data.fullName}
\u{1F4E7} <b>Email:</b> ${data.email}
${data.organization ? `\u{1F3E2} <b>Organization:</b> ${data.organization}
` : ""}${data.position ? `\u{1F4BC} <b>Position:</b> ${data.position}
` : ""}${data.reason ? `\u{1F4DD} <b>Reason:</b> ${data.reason}
` : ""}
\u23F0 <b>Submitted:</b> ${(/* @__PURE__ */ new Date()).toLocaleString("en-US", { timeZone: "Asia/Riyadh" })}

\u{1F449} Go to Settings \u2192 Registration Requests to review and approve.
    `.trim();
    const response = await fetch(
      `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          chat_id: TELEGRAM_CHAT_ID,
          text: message,
          parse_mode: "HTML"
        })
      }
    );
    const result = await response.json();
    if (!result.ok) {
      console.error("Failed to send Telegram notification:", result);
      return false;
    }
    console.log("Telegram notification sent successfully");
    return true;
  } catch (error) {
    console.error("Error sending Telegram notification:", error);
    return false;
  }
}
async function notifyRegistrationApproved(data) {
  try {
    const message = `
\u2705 <b>Registration Request Approved</b>

\u{1F464} <b>User:</b> ${data.fullName}
\u{1F4E7} <b>Email:</b> ${data.email}
\u{1F511} <b>Username:</b> ${data.username}
\u{1F454} <b>Role:</b> ${data.role}
\u23F0 <b>Approved:</b> ${(/* @__PURE__ */ new Date()).toLocaleString("en-US", { timeZone: "Asia/Riyadh" })}

Account created successfully! \u{1F389}
    `.trim();
    const response = await fetch(
      `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          chat_id: TELEGRAM_CHAT_ID,
          text: message,
          parse_mode: "HTML"
        })
      }
    );
    const result = await response.json();
    return result.ok;
  } catch (error) {
    console.error("Error sending Telegram notification:", error);
    return false;
  }
}
var TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID;
var init_telegram = __esm({
  "server/telegram.ts"() {
    "use strict";
    TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || "7625792856:AAEqRBiV39gb_3a0PScpiOZBeh4fzkD6GJE";
    TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID || "8357410084";
  }
});

// server/_core/index.ts
import "dotenv/config";
import express2 from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";

// shared/const.ts
var COOKIE_NAME = "app_session_id";
var ONE_YEAR_MS = 1e3 * 60 * 60 * 24 * 365;
var AXIOS_TIMEOUT_MS = 3e4;
var UNAUTHED_ERR_MSG = "Please login (10001)";
var NOT_ADMIN_ERR_MSG = "You do not have required permission (10002)";

// server/db.ts
import { eq, desc, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

// drizzle/schema.ts
import { integer, varchar, pgTable, text, timestamp, decimal, date, boolean, pgEnum } from "drizzle-orm/pg-core";
var roleEnum = pgEnum("role", ["admin", "viewer"]);
var statusEnum = pgEnum("status", ["pending", "approved", "rejected", "suspended"]);
var users = pgTable("users", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  openId: varchar("openId", { length: 64 }).unique(),
  username: varchar("username", { length: 100 }).unique(),
  password: varchar("password", { length: 255 }),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: roleEnum("role").default("viewer").notNull(),
  status: statusEnum("status").default("approved").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull()
});
var dashboardMetrics = pgTable("dashboard_metrics", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  // Static project information
  contractNo: varchar("contract_no", { length: 100 }).notNull(),
  startDate: date("start_date").notNull(),
  originalFinish: date("original_finish").notNull(),
  contractValue: varchar("contract_value", { length: 50 }).default("192504483"),
  contractor: text("contractor").notNull(),
  pmcm: text("pmcm").notNull(),
  pm: varchar("pm", { length: 255 }),
  // Project Manager
  projectControlLead: varchar("project_control_lead", { length: 255 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var dailyMetrics = pgTable("daily_metrics", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  dataDate: date("data_date").notNull().unique(),
  // Unique date for each record
  forecastedFinish: date("forecasted_finish"),
  plannedProgress: decimal("planned_progress", { precision: 7, scale: 4 }).notNull(),
  // percentage with 4 decimals
  actualProgress: decimal("actual_progress", { precision: 7, scale: 4 }).notNull(),
  // percentage with 4 decimals
  executedWorksValue: varchar("executed_works_value", { length: 50 }),
  pqi: decimal("pqi", { precision: 5, scale: 2 }),
  // Project Quality Index
  hsepi: decimal("hsepi", { precision: 5, scale: 2 }),
  // HSE Performance Index
  safeManHours: varchar("safe_man_hours", { length: 50 }),
  averageManpower: varchar("average_manpower", { length: 50 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var reportTypeEnum = pgEnum("report_type", ["daily", "bidaily", "weekly", "monthly"]);
var reports = pgTable("reports", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  reportType: reportTypeEnum("report_type").notNull(),
  reportDate: date("report_date").notNull(),
  dayNumber: integer("day_number"),
  preparedBy: varchar("prepared_by", { length: 255 }),
  pdfUrl: text("pdf_url"),
  pdfKey: text("pdf_key"),
  notes: text("notes"),
  uploadedBy: integer("uploaded_by").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var meetingTypeEnum = pgEnum("meeting_type", [
  "hse",
  "quality",
  "traffic",
  "interface",
  "engineering",
  "material_procurement",
  "construction",
  "progress",
  "progress_recovery"
]);
var meetingStatusEnum = pgEnum("meeting_status", ["scheduled", "completed", "cancelled"]);
var meetings = pgTable("meetings", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  meetingType: meetingTypeEnum("meeting_type").notNull(),
  meetingNumber: integer("meeting_number"),
  meetingDate: date("meeting_date").notNull(),
  meetingOwner: varchar("meeting_owner", { length: 255 }),
  minutesPdfUrl: text("minutes_pdf_url"),
  minutesPdfKey: text("minutes_pdf_key"),
  notes: text("notes"),
  status: meetingStatusEnum("status").default("scheduled").notNull(),
  uploadedBy: integer("uploaded_by").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var priorityEnum = pgEnum("priority", ["low", "medium", "high"]);
var issueStatusEnum = pgEnum("issue_status", ["open", "in_progress", "on_hold", "closed"]);
var issues = pgTable("issues", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  issueId: varchar("issue_id", { length: 50 }).notNull().unique(),
  description: text("description").notNull(),
  owner: varchar("owner", { length: 255 }),
  dueDate: date("due_date"),
  priority: priorityEnum("priority").default("medium").notNull(),
  status: issueStatusEnum("status").default("open").notNull(),
  attachmentUrl: text("attachment_url"),
  attachmentKey: text("attachment_key"),
  relatedWeeklyReportProgress: integer("related_weekly_report_progress"),
  relatedMonthlyReportSummary: text("related_monthly_report_summary"),
  daysOverdue: integer("days_overdue").default(0),
  isOverdue: boolean("is_overdue").default(false),
  createdBy: integer("created_by").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var progressMilestones = pgTable("progress_milestones", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  areaRampStage: varchar("area_ramp_stage", { length: 255 }).notNull(),
  plannedPercent: decimal("planned_percent", { precision: 5, scale: 2 }).notNull(),
  actualPercent: decimal("actual_percent", { precision: 5, scale: 2 }).notNull(),
  variancePercent: decimal("variance_percent", { precision: 5, scale: 2 }).notNull(),
  remarks: text("remarks"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var trackerTypeEnum = pgEnum("tracker_type", [
  "budget",
  "permits",
  "traffic_diversion",
  "clashes_interface",
  "engineering",
  "procurement"
]);
var trackerStatusEnum = pgEnum("tracker_status", ["todo", "in_progress", "done"]);
var projectTrackers = pgTable("project_trackers", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  trackerType: trackerTypeEnum("tracker_type").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  assignee: varchar("assignee", { length: 255 }),
  status: trackerStatusEnum("status").default("todo").notNull(),
  notes: text("notes"),
  attachmentUrl: text("attachment_url"),
  attachmentKey: text("attachment_key"),
  attachmentSummary: text("attachment_summary"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var reportCalendar = pgTable("report_calendar", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  calendarDate: date("calendar_date").notNull().unique(),
  hasReport: boolean("has_report").default(false).notNull(),
  reportId: integer("report_id"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var requestStatusEnum = pgEnum("request_status", ["pending", "approved", "rejected"]);
var userRegistrationRequests = pgTable("user_registration_requests", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  fullName: varchar("full_name", { length: 255 }).notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  organization: varchar("organization", { length: 255 }),
  position: varchar("position", { length: 255 }),
  reason: text("reason"),
  status: requestStatusEnum("status").default("pending").notNull(),
  reviewedBy: integer("reviewed_by"),
  reviewedAt: timestamp("reviewed_at"),
  rejectionReason: text("rejection_reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});

// server/_core/env.ts
var ENV = {
  appId: process.env.VITE_APP_ID ?? "",
  cookieSecret: process.env.JWT_SECRET ?? "",
  databaseUrl: process.env.DATABASE_URL ?? "",
  oAuthServerUrl: process.env.OAUTH_SERVER_URL ?? "",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
  isProduction: process.env.NODE_ENV === "production",
  forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL ?? "",
  forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY ?? ""
};

// server/db.ts
var _db = null;
async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      const client = postgres(process.env.DATABASE_URL, {
        ssl: "require",
        max: 10,
        idle_timeout: 20,
        connect_timeout: 10
      });
      _db = drizzle(client);
      console.log("[Database] Connected successfully");
    } catch (error) {
      console.error("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}
async function upsertUser(user) {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }
  try {
    const values = {
      openId: user.openId
    };
    const updateSet = {};
    const textFields = ["name", "email", "loginMethod"];
    const assignNullable = (field) => {
      const value = user[field];
      if (value === void 0) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };
    textFields.forEach(assignNullable);
    if (user.lastSignedIn !== void 0) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== void 0) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }
    if (!values.lastSignedIn) {
      values.lastSignedIn = /* @__PURE__ */ new Date();
    }
    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = /* @__PURE__ */ new Date();
    }
    await db.insert(users).values(values).onConflictDoUpdate({
      target: users.openId,
      set: updateSet
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}
async function getUserByOpenId(openId) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return void 0;
  }
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : void 0;
}
async function getLatestDashboardMetrics() {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(dashboardMetrics).orderBy(desc(dashboardMetrics.updatedAt)).limit(1);
  return result.length > 0 ? result[0] : null;
}
async function createDashboardMetrics(data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(dashboardMetrics).values(data);
  return result;
}
async function updateDashboardMetrics(id, data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(dashboardMetrics).set(data).where(eq(dashboardMetrics.id, id));
}
async function getLatestDailyMetrics() {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(dailyMetrics).orderBy(desc(dailyMetrics.dataDate)).limit(1);
  return result.length > 0 ? result[0] : null;
}
async function getAllDailyMetrics() {
  const db = await getDb();
  if (!db) return [];
  const result = await db.select().from(dailyMetrics).orderBy(desc(dailyMetrics.dataDate));
  return result;
}
async function getDailyMetricsByDate(date2) {
  const db = await getDb();
  if (!db) return null;
  const targetDate = new Date(date2);
  targetDate.setUTCHours(0, 0, 0, 0);
  const dateStr = targetDate.toISOString().split("T")[0];
  const result = await db.select().from(dailyMetrics).where(sql`DATE(${dailyMetrics.dataDate}) = ${dateStr}`).limit(1);
  return result.length > 0 ? result[0] : null;
}
async function upsertDailyMetrics(data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const existing = await getDailyMetricsByDate(typeof data.dataDate === "string" ? data.dataDate : data.dataDate.toISOString().split("T")[0]);
  if (existing) {
    const dateValue = typeof data.dataDate === "string" ? new Date(data.dataDate) : data.dataDate;
    const { id, createdAt, updatedAt, ...updateData } = data;
    const cleanData = Object.fromEntries(
      Object.entries(updateData).filter(([_, v]) => v !== void 0)
    );
    await db.update(dailyMetrics).set({ ...cleanData, dataDate: dateValue }).where(eq(dailyMetrics.id, existing.id));
    return { id: existing.id, isNew: false };
  } else {
    const result = await db.insert(dailyMetrics).values(data).returning({ id: dailyMetrics.id });
    return { id: result[0].id, isNew: true };
  }
}
async function getLatestDataDate() {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select({ dataDate: dailyMetrics.dataDate }).from(dailyMetrics).orderBy(desc(dailyMetrics.dataDate)).limit(1);
  if (result.length === 0) return null;
  const date2 = result[0].dataDate;
  return date2 instanceof Date ? date2.toISOString().split("T")[0] : String(date2);
}
async function getAllReports() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(reports).orderBy(desc(reports.reportDate));
}
async function getReportsByType(reportType) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(reports).where(eq(reports.reportType, reportType)).orderBy(desc(reports.reportDate));
}
async function getReportsByDateRange(startDate, endDate) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(reports).where(sql`${reports.reportDate} >= ${startDate} AND ${reports.reportDate} <= ${endDate}`).orderBy(desc(reports.reportDate));
}
async function createReport(data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(reports).values(data);
  return result;
}
async function deleteReport(id) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(reports).where(eq(reports.id, id));
}
async function getAllMeetings() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(meetings).orderBy(desc(meetings.meetingDate));
}
async function getMeetingsByType(meetingType) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(meetings).where(eq(meetings.meetingType, meetingType)).orderBy(desc(meetings.meetingDate));
}
async function createMeeting(data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(meetings).values(data);
  return result;
}
async function updateMeeting(id, data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(meetings).set(data).where(eq(meetings.id, id));
}
async function deleteMeeting(id) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(meetings).where(eq(meetings.id, id));
}
async function getAllIssues() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(issues).orderBy(desc(issues.createdAt));
}
async function getIssuesByStatus(status) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(issues).where(eq(issues.status, status)).orderBy(desc(issues.createdAt));
}
async function createIssue(data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(issues).values(data);
  return result;
}
async function updateIssue(id, data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(issues).set(data).where(eq(issues.id, id));
}
async function deleteIssue(id) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(issues).where(eq(issues.id, id));
}
async function getAllProgressMilestones() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(progressMilestones).orderBy(desc(progressMilestones.createdAt));
}
async function createProgressMilestone(data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(progressMilestones).values(data);
  return result;
}
async function updateProgressMilestone(id, data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(progressMilestones).set(data).where(eq(progressMilestones.id, id));
}
async function deleteProgressMilestone(id) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(progressMilestones).where(eq(progressMilestones.id, id));
}
async function getAllProjectTrackers() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(projectTrackers).orderBy(desc(projectTrackers.createdAt));
}
async function getProjectTrackersByType(trackerType) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(projectTrackers).where(eq(projectTrackers.trackerType, trackerType)).orderBy(desc(projectTrackers.createdAt));
}
async function createProjectTracker(data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(projectTrackers).values(data);
  return result;
}
async function updateProjectTracker(id, data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(projectTrackers).set(data).where(eq(projectTrackers.id, id));
}
async function deleteProjectTracker(id) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(projectTrackers).where(eq(projectTrackers.id, id));
}
async function createRegistrationRequest(data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(userRegistrationRequests).values(data);
  return result;
}
async function getAllRegistrationRequests() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(userRegistrationRequests).orderBy(desc(userRegistrationRequests.createdAt));
}
async function getPendingRegistrationRequests() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(userRegistrationRequests).where(eq(userRegistrationRequests.status, "pending")).orderBy(desc(userRegistrationRequests.createdAt));
}
async function approveRegistrationRequest(requestId, reviewedBy, username, password, role) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const [request] = await db.select().from(userRegistrationRequests).where(eq(userRegistrationRequests.id, requestId));
  if (!request) {
    throw new Error("Registration request not found");
  }
  if (request.status !== "pending") {
    throw new Error("Request has already been processed");
  }
  const bcrypt2 = await import("bcryptjs");
  const hashedPassword = await bcrypt2.hash(password, 10);
  await db.insert(users).values({
    username,
    password: hashedPassword,
    name: request.fullName,
    email: request.email,
    role,
    status: "approved",
    loginMethod: "local"
  });
  await db.update(userRegistrationRequests).set({
    status: "approved",
    reviewedBy,
    reviewedAt: /* @__PURE__ */ new Date()
  }).where(eq(userRegistrationRequests.id, requestId));
  return { success: true, username };
}
async function rejectRegistrationRequest(requestId, reviewedBy, reason) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(userRegistrationRequests).set({
    status: "rejected",
    reviewedBy,
    reviewedAt: /* @__PURE__ */ new Date(),
    rejectionReason: reason
  }).where(eq(userRegistrationRequests.id, requestId));
}
async function deleteRegistrationRequest(id) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(userRegistrationRequests).where(eq(userRegistrationRequests.id, id));
}

// server/_core/cookies.ts
function isSecureRequest(req) {
  if (req.protocol === "https") return true;
  const forwardedProto = req.headers["x-forwarded-proto"];
  if (!forwardedProto) return false;
  const protoList = Array.isArray(forwardedProto) ? forwardedProto : forwardedProto.split(",");
  return protoList.some((proto) => proto.trim().toLowerCase() === "https");
}
function getSessionCookieOptions(req) {
  return {
    httpOnly: true,
    path: "/",
    sameSite: "none",
    secure: isSecureRequest(req)
  };
}

// shared/_core/errors.ts
var HttpError = class extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
    this.name = "HttpError";
  }
};
var ForbiddenError = (msg) => new HttpError(403, msg);

// server/_core/sdk.ts
import axios from "axios";
import { parse as parseCookieHeader } from "cookie";
import { SignJWT as SignJWT2, jwtVerify } from "jose";

// server/auth.ts
import { TRPCError } from "@trpc/server";
import bcrypt from "bcryptjs";
import { eq as eq2 } from "drizzle-orm";
import { SignJWT } from "jose";
var JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || "fallback-secret-key");
async function hashPassword(password) {
  return bcrypt.hash(password, 10);
}
async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}
async function createUser(data) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
  const hashedPassword = await hashPassword(data.password);
  const [result] = await db.insert(users).values({
    username: data.username,
    password: hashedPassword,
    name: data.name,
    email: data.email,
    role: data.role,
    loginMethod: "password"
  });
  return { success: true, userId: Number(result.insertId) };
}
async function authenticateUser(username, password) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
  const [user] = await db.select().from(users).where(eq2(users.username, username)).limit(1);
  if (!user || !user.password) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid username or password" });
  }
  const isValid = await verifyPassword(password, user.password);
  if (!isValid) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid username or password" });
  }
  if (user.status === "suspended") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Your account has been suspended. Please contact an administrator." });
  }
  if (user.status === "pending" || user.status === "rejected") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Your account is not approved yet." });
  }
  await db.update(users).set({ lastSignedIn: /* @__PURE__ */ new Date() }).where(eq2(users.id, user.id));
  const token = await new SignJWT({
    userId: user.id,
    username: user.username,
    role: user.role
  }).setProtectedHeader({ alg: "HS256" }).setExpirationTime("7d").sign(JWT_SECRET);
  return {
    user: {
      id: user.id,
      username: user.username,
      name: user.name,
      email: user.email,
      role: user.role
    },
    token
  };
}
async function getUserById(id) {
  const db = await getDb();
  if (!db) return null;
  const [user] = await db.select().from(users).where(eq2(users.id, id)).limit(1);
  return user || null;
}
async function changePassword(userId, oldPassword, newPassword) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
  const [user] = await db.select().from(users).where(eq2(users.id, userId)).limit(1);
  if (!user || !user.password) {
    throw new TRPCError({ code: "NOT_FOUND", message: "User not found" });
  }
  const isValid = await verifyPassword(oldPassword, user.password);
  if (!isValid) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Current password is incorrect" });
  }
  const hashedPassword = await hashPassword(newPassword);
  await db.update(users).set({ password: hashedPassword }).where(eq2(users.id, userId));
  return { success: true };
}
async function getAllUsers() {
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
    lastSignedIn: users.lastSignedIn
  }).from(users);
  return allUsers;
}
async function updateUser(userId, data) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
  await db.update(users).set(data).where(eq2(users.id, userId));
  return { success: true };
}
async function deleteUser(userId) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
  await db.delete(users).where(eq2(users.id, userId));
  return { success: true };
}

// server/_core/sdk.ts
var isNonEmptyString = (value) => typeof value === "string" && value.length > 0;
var EXCHANGE_TOKEN_PATH = `/webdev.v1.WebDevAuthPublicService/ExchangeToken`;
var GET_USER_INFO_PATH = `/webdev.v1.WebDevAuthPublicService/GetUserInfo`;
var GET_USER_INFO_WITH_JWT_PATH = `/webdev.v1.WebDevAuthPublicService/GetUserInfoWithJwt`;
var OAuthService = class {
  constructor(client) {
    this.client = client;
    console.log("[OAuth] Initialized with baseURL:", ENV.oAuthServerUrl);
    if (!ENV.oAuthServerUrl) {
      console.error(
        "[OAuth] ERROR: OAUTH_SERVER_URL is not configured! Set OAUTH_SERVER_URL environment variable."
      );
    }
  }
  decodeState(state) {
    const redirectUri = atob(state);
    return redirectUri;
  }
  async getTokenByCode(code, state) {
    const payload = {
      clientId: ENV.appId,
      grantType: "authorization_code",
      code,
      redirectUri: this.decodeState(state)
    };
    const { data } = await this.client.post(
      EXCHANGE_TOKEN_PATH,
      payload
    );
    return data;
  }
  async getUserInfoByToken(token) {
    const { data } = await this.client.post(
      GET_USER_INFO_PATH,
      {
        accessToken: token.accessToken
      }
    );
    return data;
  }
};
var createOAuthHttpClient = () => axios.create({
  baseURL: ENV.oAuthServerUrl,
  timeout: AXIOS_TIMEOUT_MS
});
var SDKServer = class {
  client;
  oauthService;
  constructor(client = createOAuthHttpClient()) {
    this.client = client;
    this.oauthService = new OAuthService(this.client);
  }
  deriveLoginMethod(platforms, fallback) {
    if (fallback && fallback.length > 0) return fallback;
    if (!Array.isArray(platforms) || platforms.length === 0) return null;
    const set = new Set(
      platforms.filter((p) => typeof p === "string")
    );
    if (set.has("REGISTERED_PLATFORM_EMAIL")) return "email";
    if (set.has("REGISTERED_PLATFORM_GOOGLE")) return "google";
    if (set.has("REGISTERED_PLATFORM_APPLE")) return "apple";
    if (set.has("REGISTERED_PLATFORM_MICROSOFT") || set.has("REGISTERED_PLATFORM_AZURE"))
      return "microsoft";
    if (set.has("REGISTERED_PLATFORM_GITHUB")) return "github";
    const first = Array.from(set)[0];
    return first ? first.toLowerCase() : null;
  }
  /**
   * Exchange OAuth authorization code for access token
   * @example
   * const tokenResponse = await sdk.exchangeCodeForToken(code, state);
   */
  async exchangeCodeForToken(code, state) {
    return this.oauthService.getTokenByCode(code, state);
  }
  /**
   * Get user information using access token
   * @example
   * const userInfo = await sdk.getUserInfo(tokenResponse.accessToken);
   */
  async getUserInfo(accessToken) {
    const data = await this.oauthService.getUserInfoByToken({
      accessToken
    });
    const loginMethod = this.deriveLoginMethod(
      data?.platforms,
      data?.platform ?? data.platform ?? null
    );
    return {
      ...data,
      platform: loginMethod,
      loginMethod
    };
  }
  parseCookies(cookieHeader) {
    if (!cookieHeader) {
      return /* @__PURE__ */ new Map();
    }
    const parsed = parseCookieHeader(cookieHeader);
    return new Map(Object.entries(parsed));
  }
  getSessionSecret() {
    const secret = ENV.cookieSecret;
    return new TextEncoder().encode(secret);
  }
  /**
   * Create a session token for a Manus user openId
   * @example
   * const sessionToken = await sdk.createSessionToken(userInfo.openId);
   */
  async createSessionToken(openId, options = {}) {
    return this.signSession(
      {
        openId,
        appId: ENV.appId,
        name: options.name || ""
      },
      options
    );
  }
  async signSession(payload, options = {}) {
    const issuedAt = Date.now();
    const expiresInMs = options.expiresInMs ?? ONE_YEAR_MS;
    const expirationSeconds = Math.floor((issuedAt + expiresInMs) / 1e3);
    const secretKey = this.getSessionSecret();
    return new SignJWT2({
      openId: payload.openId,
      appId: payload.appId,
      name: payload.name
    }).setProtectedHeader({ alg: "HS256", typ: "JWT" }).setExpirationTime(expirationSeconds).sign(secretKey);
  }
  async verifySession(cookieValue) {
    if (!cookieValue) {
      console.warn("[Auth] Missing session cookie");
      return null;
    }
    try {
      const secretKey = this.getSessionSecret();
      const { payload } = await jwtVerify(cookieValue, secretKey, {
        algorithms: ["HS256"]
      });
      const { openId, appId, name } = payload;
      if (!isNonEmptyString(openId) || !isNonEmptyString(appId) || !isNonEmptyString(name)) {
        console.warn("[Auth] Session payload missing required fields");
        return null;
      }
      return {
        openId,
        appId,
        name
      };
    } catch (error) {
      console.warn("[Auth] Session verification failed", String(error));
      return null;
    }
  }
  async getUserInfoWithJwt(jwtToken) {
    const payload = {
      jwtToken,
      projectId: ENV.appId
    };
    const { data } = await this.client.post(
      GET_USER_INFO_WITH_JWT_PATH,
      payload
    );
    const loginMethod = this.deriveLoginMethod(
      data?.platforms,
      data?.platform ?? data.platform ?? null
    );
    return {
      ...data,
      platform: loginMethod,
      loginMethod
    };
  }
  async authenticateRequest(req) {
    const cookies = this.parseCookies(req.headers.cookie);
    const authToken = cookies.get("auth_token");
    if (authToken) {
      try {
        const JWT_SECRET2 = new TextEncoder().encode(process.env.JWT_SECRET || "fallback-secret-key");
        const { payload } = await jwtVerify(authToken, JWT_SECRET2, { algorithms: ["HS256"] });
        const userId = payload.userId;
        if (userId) {
          const user2 = await getUserById(userId);
          if (user2) {
            return user2;
          }
        }
      } catch (error) {
        console.warn("[Auth] auth_token verification failed:", error);
      }
    }
    const sessionCookie = cookies.get(COOKIE_NAME);
    const session = await this.verifySession(sessionCookie);
    if (!session) {
      throw ForbiddenError("Invalid session cookie");
    }
    const sessionUserId = session.openId;
    const signedInAt = /* @__PURE__ */ new Date();
    let user = await getUserByOpenId(sessionUserId);
    if (!user) {
      try {
        const userInfo = await this.getUserInfoWithJwt(sessionCookie ?? "");
        await upsertUser({
          openId: userInfo.openId,
          name: userInfo.name || null,
          email: userInfo.email ?? null,
          loginMethod: userInfo.loginMethod ?? userInfo.platform ?? null,
          lastSignedIn: signedInAt
        });
        user = await getUserByOpenId(userInfo.openId);
      } catch (error) {
        console.error("[Auth] Failed to sync user from OAuth:", error);
        throw ForbiddenError("Failed to sync user info");
      }
    }
    if (!user) {
      throw ForbiddenError("User not found");
    }
    await upsertUser({
      openId: user.openId,
      lastSignedIn: signedInAt
    });
    return user;
  }
};
var sdk = new SDKServer();

// server/_core/oauth.ts
function getQueryParam(req, key) {
  const value = req.query[key];
  return typeof value === "string" ? value : void 0;
}
function registerOAuthRoutes(app) {
  app.get("/api/oauth/callback", async (req, res) => {
    const code = getQueryParam(req, "code");
    const state = getQueryParam(req, "state");
    if (!code || !state) {
      res.status(400).json({ error: "code and state are required" });
      return;
    }
    try {
      const tokenResponse = await sdk.exchangeCodeForToken(code, state);
      const userInfo = await sdk.getUserInfo(tokenResponse.accessToken);
      if (!userInfo.openId) {
        res.status(400).json({ error: "openId missing from user info" });
        return;
      }
      await upsertUser({
        openId: userInfo.openId,
        name: userInfo.name || null,
        email: userInfo.email ?? null,
        loginMethod: userInfo.loginMethod ?? userInfo.platform ?? null,
        lastSignedIn: /* @__PURE__ */ new Date()
      });
      const sessionToken = await sdk.createSessionToken(userInfo.openId, {
        name: userInfo.name || "",
        expiresInMs: ONE_YEAR_MS
      });
      const cookieOptions = getSessionCookieOptions(req);
      res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });
      res.redirect(302, "/");
    } catch (error) {
      console.error("[OAuth] Callback failed", error);
      res.status(500).json({ error: "OAuth callback failed" });
    }
  });
}

// server/routers.ts
import { TRPCError as TRPCError4 } from "@trpc/server";
import { z as z2 } from "zod";

// server/_core/systemRouter.ts
import { z } from "zod";

// server/_core/notification.ts
import { TRPCError as TRPCError2 } from "@trpc/server";
var TITLE_MAX_LENGTH = 1200;
var CONTENT_MAX_LENGTH = 2e4;
var trimValue = (value) => value.trim();
var isNonEmptyString2 = (value) => typeof value === "string" && value.trim().length > 0;
var buildEndpointUrl = (baseUrl) => {
  const normalizedBase = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return new URL(
    "webdevtoken.v1.WebDevService/SendNotification",
    normalizedBase
  ).toString();
};
var validatePayload = (input) => {
  if (!isNonEmptyString2(input.title)) {
    throw new TRPCError2({
      code: "BAD_REQUEST",
      message: "Notification title is required."
    });
  }
  if (!isNonEmptyString2(input.content)) {
    throw new TRPCError2({
      code: "BAD_REQUEST",
      message: "Notification content is required."
    });
  }
  const title = trimValue(input.title);
  const content = trimValue(input.content);
  if (title.length > TITLE_MAX_LENGTH) {
    throw new TRPCError2({
      code: "BAD_REQUEST",
      message: `Notification title must be at most ${TITLE_MAX_LENGTH} characters.`
    });
  }
  if (content.length > CONTENT_MAX_LENGTH) {
    throw new TRPCError2({
      code: "BAD_REQUEST",
      message: `Notification content must be at most ${CONTENT_MAX_LENGTH} characters.`
    });
  }
  return { title, content };
};
async function notifyOwner(payload) {
  const { title, content } = validatePayload(payload);
  if (!ENV.forgeApiUrl) {
    throw new TRPCError2({
      code: "INTERNAL_SERVER_ERROR",
      message: "Notification service URL is not configured."
    });
  }
  if (!ENV.forgeApiKey) {
    throw new TRPCError2({
      code: "INTERNAL_SERVER_ERROR",
      message: "Notification service API key is not configured."
    });
  }
  const endpoint = buildEndpointUrl(ENV.forgeApiUrl);
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        accept: "application/json",
        authorization: `Bearer ${ENV.forgeApiKey}`,
        "content-type": "application/json",
        "connect-protocol-version": "1"
      },
      body: JSON.stringify({ title, content })
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.warn(
        `[Notification] Failed to notify owner (${response.status} ${response.statusText})${detail ? `: ${detail}` : ""}`
      );
      return false;
    }
    return true;
  } catch (error) {
    console.warn("[Notification] Error calling notification service:", error);
    return false;
  }
}

// server/_core/trpc.ts
import { initTRPC, TRPCError as TRPCError3 } from "@trpc/server";
import superjson from "superjson";
var t = initTRPC.context().create({
  transformer: superjson
});
var router = t.router;
var publicProcedure = t.procedure;
var requireUser = t.middleware(async (opts) => {
  const { ctx, next } = opts;
  if (!ctx.user) {
    throw new TRPCError3({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  }
  return next({
    ctx: {
      ...ctx,
      user: ctx.user
    }
  });
});
var protectedProcedure = t.procedure.use(requireUser);
var adminProcedure = t.procedure.use(
  t.middleware(async (opts) => {
    const { ctx, next } = opts;
    if (!ctx.user || ctx.user.role !== "admin") {
      throw new TRPCError3({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
    }
    return next({
      ctx: {
        ...ctx,
        user: ctx.user
      }
    });
  })
);

// server/_core/systemRouter.ts
var systemRouter = router({
  health: publicProcedure.input(
    z.object({
      timestamp: z.number().min(0, "timestamp cannot be negative")
    })
  ).query(() => ({
    ok: true
  })),
  notifyOwner: adminProcedure.input(
    z.object({
      title: z.string().min(1, "title is required"),
      content: z.string().min(1, "content is required")
    })
  ).mutation(async ({ input }) => {
    const delivered = await notifyOwner(input);
    return {
      success: delivered
    };
  })
});

// server/storage.ts
function getStorageConfig() {
  const baseUrl = ENV.forgeApiUrl;
  const apiKey = ENV.forgeApiKey;
  if (!baseUrl || !apiKey) {
    throw new Error(
      "Storage proxy credentials missing: set BUILT_IN_FORGE_API_URL and BUILT_IN_FORGE_API_KEY"
    );
  }
  return { baseUrl: baseUrl.replace(/\/+$/, ""), apiKey };
}
function buildUploadUrl(baseUrl, relKey) {
  const url = new URL("v1/storage/upload", ensureTrailingSlash(baseUrl));
  url.searchParams.set("path", normalizeKey(relKey));
  return url;
}
function ensureTrailingSlash(value) {
  return value.endsWith("/") ? value : `${value}/`;
}
function normalizeKey(relKey) {
  return relKey.replace(/^\/+/, "");
}
function toFormData(data, contentType, fileName) {
  const blob = typeof data === "string" ? new Blob([data], { type: contentType }) : new Blob([data], { type: contentType });
  const form = new FormData();
  form.append("file", blob, fileName || "file");
  return form;
}
function buildAuthHeaders(apiKey) {
  return { Authorization: `Bearer ${apiKey}` };
}
async function storagePut(relKey, data, contentType = "application/octet-stream") {
  const { baseUrl, apiKey } = getStorageConfig();
  const key = normalizeKey(relKey);
  const uploadUrl = buildUploadUrl(baseUrl, key);
  const formData = toFormData(data, contentType, key.split("/").pop() ?? key);
  const response = await fetch(uploadUrl, {
    method: "POST",
    headers: buildAuthHeaders(apiKey),
    body: formData
  });
  if (!response.ok) {
    const message = await response.text().catch(() => response.statusText);
    throw new Error(
      `Storage upload failed (${response.status} ${response.statusText}): ${message}`
    );
  }
  const url = (await response.json()).url;
  return { key, url };
}

// server/routers.ts
var adminProcedure2 = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError4({ code: "FORBIDDEN", message: "Admin access required" });
  }
  return next({ ctx });
});
var appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    login: publicProcedure.input(z2.object({ username: z2.string(), password: z2.string() })).mutation(async ({ input, ctx }) => {
      const result = await authenticateUser(input.username, input.password);
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.cookie("auth_token", result.token, {
        ...cookieOptions,
        maxAge: 7 * 24 * 60 * 60 * 1e3
        // 7 days
      });
      return { success: true, user: result.user };
    }),
    register: adminProcedure2.input(
      z2.object({
        username: z2.string(),
        password: z2.string(),
        name: z2.string(),
        email: z2.string().optional(),
        role: z2.enum(["admin", "viewer"])
      })
    ).mutation(async ({ input }) => {
      return await createUser(input);
    }),
    changePassword: protectedProcedure.input(
      z2.object({
        oldPassword: z2.string(),
        newPassword: z2.string().min(6, "Password must be at least 6 characters")
      })
    ).mutation(async ({ input, ctx }) => {
      return await changePassword(ctx.user.id, input.oldPassword, input.newPassword);
    }),
    getAllUsers: adminProcedure2.query(async () => {
      return await getAllUsers();
    }),
    updateUser: adminProcedure2.input(
      z2.object({
        userId: z2.number(),
        name: z2.string().optional(),
        email: z2.string().optional(),
        role: z2.enum(["admin", "viewer"]).optional()
      })
    ).mutation(async ({ input }) => {
      const { userId, ...data } = input;
      return await updateUser(userId, data);
    }),
    deleteUser: adminProcedure2.input(z2.object({ userId: z2.number() })).mutation(async ({ input }) => {
      return await deleteUser(input.userId);
    }),
    suspendUser: adminProcedure2.input(z2.object({ userId: z2.number() })).mutation(async ({ input }) => {
      return await updateUser(input.userId, { status: "suspended" });
    }),
    activateUser: adminProcedure2.input(z2.object({ userId: z2.number() })).mutation(async ({ input }) => {
      return await updateUser(input.userId, { status: "approved" });
    }),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      ctx.res.clearCookie("auth_token", { ...cookieOptions, maxAge: -1 });
      return { success: true };
    })
  }),
  // ==================== DASHBOARD ====================
  dashboard: router({
    getLatest: publicProcedure.query(async () => {
      return await getLatestDashboardMetrics();
    }),
    update: adminProcedure2.input(
      z2.object({
        id: z2.number().optional(),
        contractNo: z2.string(),
        startDate: z2.string(),
        originalFinish: z2.string(),
        forecastedFinish: z2.string().optional(),
        plannedProgress: z2.string(),
        actualProgress: z2.string(),
        contractor: z2.string(),
        pmcm: z2.string(),
        projectDescription: z2.string().optional(),
        projectControlLead: z2.string().optional(),
        reportTime: z2.string().optional(),
        executedWorksValue: z2.string().optional(),
        pqi: z2.string().optional(),
        hsepi: z2.string().optional(),
        safeManHours: z2.string().optional(),
        averageManpower: z2.string().optional()
      })
    ).mutation(async ({ input }) => {
      const data = {
        ...input,
        startDate: new Date(input.startDate),
        originalFinish: new Date(input.originalFinish),
        forecastedFinish: input.forecastedFinish ? new Date(input.forecastedFinish) : null
      };
      if (input.id) {
        await updateDashboardMetrics(input.id, data);
        return { success: true, id: input.id };
      } else {
        const result = await createDashboardMetrics(data);
        return { success: true, id: Number(result[0].insertId) };
      }
    }),
    // Daily metrics procedures
    getLatestDaily: publicProcedure.query(async () => {
      return await getLatestDailyMetrics();
    }),
    getAllDaily: publicProcedure.query(async () => {
      return await getAllDailyMetrics();
    }),
    // Get daily metrics by specific date - Fixed for Aug 3rd issue
    getDailyByDate: publicProcedure.input(z2.object({ date: z2.string() })).query(async ({ input }) => {
      return await getDailyMetricsByDate(input.date);
    }),
    getLatestDataDate: publicProcedure.query(async () => {
      return await getLatestDataDate();
    }),
    updateDaily: adminProcedure2.input(
      z2.object({
        dataDate: z2.string(),
        forecastedFinish: z2.string().optional(),
        plannedProgress: z2.string(),
        actualProgress: z2.string(),
        executedWorksValue: z2.string().optional(),
        pqi: z2.string().optional(),
        hsepi: z2.string().optional(),
        safeManHours: z2.string().optional(),
        averageManpower: z2.string().optional()
      })
    ).mutation(async ({ input }) => {
      const data = {
        dataDate: input.dataDate,
        forecastedFinish: input.forecastedFinish || void 0,
        plannedProgress: parseFloat(input.plannedProgress),
        actualProgress: parseFloat(input.actualProgress),
        executedWorksValue: input.executedWorksValue ? parseFloat(input.executedWorksValue) : void 0,
        pqi: input.pqi ? parseFloat(input.pqi) : void 0,
        hsepi: input.hsepi ? parseFloat(input.hsepi) : void 0,
        safeManHours: input.safeManHours ? parseInt(input.safeManHours) : void 0,
        averageManpower: input.averageManpower ? parseInt(input.averageManpower) : void 0
      };
      const result = await upsertDailyMetrics(data);
      return { success: true, ...result };
    })
  }),
  // ==================== REPORTS ====================
  reports: router({
    getAll: publicProcedure.query(async () => {
      return await getAllReports();
    }),
    getByType: publicProcedure.input(z2.string()).query(async ({ input }) => {
      return await getReportsByType(input);
    }),
    getByDateRange: publicProcedure.input(z2.object({ startDate: z2.string(), endDate: z2.string() })).query(async ({ input }) => {
      return await getReportsByDateRange(input.startDate, input.endDate);
    }),
    create: adminProcedure2.input(
      z2.object({
        reportType: z2.enum(["daily", "bidaily", "weekly", "monthly"]),
        reportDate: z2.string(),
        dayNumber: z2.number().optional(),
        preparedBy: z2.string().optional(),
        pdfUrl: z2.string().optional(),
        pdfKey: z2.string().optional(),
        notes: z2.string().optional()
      })
    ).mutation(async ({ input, ctx }) => {
      const result = await createReport({
        ...input,
        reportDate: new Date(input.reportDate),
        uploadedBy: ctx.user.id
      });
      return { success: true, id: Number(result[0].insertId) };
    }),
    delete: adminProcedure2.input(z2.number()).mutation(async ({ input }) => {
      await deleteReport(input);
      return { success: true };
    }),
    uploadPdf: adminProcedure2.input(
      z2.object({
        fileName: z2.string(),
        fileData: z2.string(),
        // base64
        contentType: z2.string()
      })
    ).mutation(async ({ input }) => {
      const buffer = Buffer.from(input.fileData, "base64");
      const fileKey = `reports/${Date.now()}-${input.fileName}`;
      const { url } = await storagePut(fileKey, buffer, input.contentType);
      return { url, key: fileKey };
    })
  }),
  // ==================== MEETINGS ====================
  meetings: router({
    getAll: publicProcedure.query(async () => {
      return await getAllMeetings();
    }),
    getByType: publicProcedure.input(z2.string()).query(async ({ input }) => {
      return await getMeetingsByType(input);
    }),
    create: adminProcedure2.input(
      z2.object({
        meetingType: z2.enum([
          "hse",
          "quality",
          "traffic",
          "interface",
          "engineering",
          "material_procurement",
          "construction",
          "progress",
          "progress_recovery"
        ]),
        meetingNumber: z2.number().optional(),
        meetingDate: z2.string(),
        meetingOwner: z2.string().optional(),
        minutesPdfUrl: z2.string().optional(),
        minutesPdfKey: z2.string().optional(),
        notes: z2.string().optional(),
        status: z2.enum(["scheduled", "completed", "cancelled"]).default("scheduled")
      })
    ).mutation(async ({ input, ctx }) => {
      const result = await createMeeting({
        ...input,
        meetingDate: new Date(input.meetingDate),
        uploadedBy: ctx.user.id
      });
      return { success: true, id: Number(result[0].insertId) };
    }),
    update: adminProcedure2.input(
      z2.object({
        id: z2.number(),
        meetingNumber: z2.number().optional(),
        meetingDate: z2.string().optional(),
        meetingOwner: z2.string().optional(),
        minutesPdfUrl: z2.string().optional(),
        minutesPdfKey: z2.string().optional(),
        notes: z2.string().optional(),
        status: z2.enum(["scheduled", "completed", "cancelled"]).optional()
      })
    ).mutation(async ({ input }) => {
      const { id, ...data } = input;
      const updateData = data.meetingDate ? { ...data, meetingDate: new Date(data.meetingDate) } : data;
      await updateMeeting(id, updateData);
      return { success: true };
    }),
    delete: adminProcedure2.input(z2.number()).mutation(async ({ input }) => {
      await deleteMeeting(input);
      return { success: true };
    }),
    uploadPdf: adminProcedure2.input(
      z2.object({
        fileName: z2.string(),
        fileData: z2.string(),
        // base64
        contentType: z2.string()
      })
    ).mutation(async ({ input }) => {
      const buffer = Buffer.from(input.fileData, "base64");
      const fileKey = `meetings/${Date.now()}-${input.fileName}`;
      const { url } = await storagePut(fileKey, buffer, input.contentType);
      return { url, key: fileKey };
    })
  }),
  // ==================== ISSUES ====================
  issues: router({
    getAll: publicProcedure.query(async () => {
      return await getAllIssues();
    }),
    getByStatus: publicProcedure.input(z2.string()).query(async ({ input }) => {
      return await getIssuesByStatus(input);
    }),
    create: adminProcedure2.input(
      z2.object({
        issueId: z2.string(),
        description: z2.string(),
        owner: z2.string().optional(),
        dueDate: z2.string().optional(),
        priority: z2.enum(["low", "medium", "high"]).default("medium"),
        status: z2.enum(["open", "in_progress", "on_hold", "closed"]).default("open"),
        attachmentUrl: z2.string().optional(),
        attachmentKey: z2.string().optional(),
        relatedWeeklyReportProgress: z2.number().optional(),
        relatedMonthlyReportSummary: z2.string().optional(),
        daysOverdue: z2.number().default(0),
        isOverdue: z2.boolean().default(false)
      })
    ).mutation(async ({ input, ctx }) => {
      const result = await createIssue({
        ...input,
        dueDate: input.dueDate ? new Date(input.dueDate) : void 0,
        createdBy: ctx.user.id
      });
      return { success: true, id: Number(result[0].insertId) };
    }),
    update: adminProcedure2.input(
      z2.object({
        id: z2.number(),
        description: z2.string().optional(),
        owner: z2.string().optional(),
        dueDate: z2.string().optional(),
        priority: z2.enum(["low", "medium", "high"]).optional(),
        status: z2.enum(["open", "in_progress", "on_hold", "closed"]).optional(),
        attachmentUrl: z2.string().optional(),
        attachmentKey: z2.string().optional(),
        relatedWeeklyReportProgress: z2.number().optional(),
        relatedMonthlyReportSummary: z2.string().optional(),
        daysOverdue: z2.number().optional(),
        isOverdue: z2.boolean().optional()
      })
    ).mutation(async ({ input }) => {
      const { id, ...data } = input;
      const updateData = data.dueDate ? { ...data, dueDate: new Date(data.dueDate) } : data;
      await updateIssue(id, updateData);
      return { success: true };
    }),
    delete: adminProcedure2.input(z2.number()).mutation(async ({ input }) => {
      await deleteIssue(input);
      return { success: true };
    })
  }),
  // ==================== PROGRESS ====================
  progress: router({
    getAll: publicProcedure.query(async () => {
      return await getAllProgressMilestones();
    }),
    create: adminProcedure2.input(
      z2.object({
        areaRampStage: z2.string(),
        plannedPercent: z2.string(),
        actualPercent: z2.string(),
        variancePercent: z2.string(),
        remarks: z2.string().optional()
      })
    ).mutation(async ({ input }) => {
      const result = await createProgressMilestone(input);
      return { success: true, id: Number(result[0].insertId) };
    }),
    update: adminProcedure2.input(
      z2.object({
        id: z2.number(),
        areaRampStage: z2.string().optional(),
        plannedPercent: z2.string().optional(),
        actualPercent: z2.string().optional(),
        variancePercent: z2.string().optional(),
        remarks: z2.string().optional()
      })
    ).mutation(async ({ input }) => {
      const { id, ...data } = input;
      await updateProgressMilestone(id, data);
      return { success: true };
    }),
    delete: adminProcedure2.input(z2.number()).mutation(async ({ input }) => {
      await deleteProgressMilestone(input);
      return { success: true };
    })
  }),
  // ==================== PROJECT TRACKERS ====================
  trackers: router({
    getAll: publicProcedure.query(async () => {
      return await getAllProjectTrackers();
    }),
    getByType: publicProcedure.input(z2.string()).query(async ({ input }) => {
      return await getProjectTrackersByType(input);
    }),
    create: adminProcedure2.input(
      z2.object({
        trackerType: z2.enum([
          "budget",
          "permits",
          "traffic_diversion",
          "clashes_interface",
          "engineering",
          "procurement"
        ]),
        name: z2.string(),
        assignee: z2.string().optional(),
        status: z2.enum(["todo", "in_progress", "done"]).default("todo"),
        notes: z2.string().optional(),
        attachmentUrl: z2.string().optional(),
        attachmentKey: z2.string().optional(),
        attachmentSummary: z2.string().optional()
      })
    ).mutation(async ({ input }) => {
      const result = await createProjectTracker(input);
      return { success: true, id: Number(result[0].insertId) };
    }),
    update: adminProcedure2.input(
      z2.object({
        id: z2.number(),
        name: z2.string().optional(),
        assignee: z2.string().optional(),
        status: z2.enum(["todo", "in_progress", "done"]).optional(),
        notes: z2.string().optional(),
        attachmentUrl: z2.string().optional(),
        attachmentKey: z2.string().optional(),
        attachmentSummary: z2.string().optional()
      })
    ).mutation(async ({ input }) => {
      const { id, ...data } = input;
      await updateProjectTracker(id, data);
      return { success: true };
    }),
    delete: adminProcedure2.input(z2.number()).mutation(async ({ input }) => {
      await deleteProjectTracker(input);
      return { success: true };
    })
  }),
  // ==================== REGISTRATION REQUESTS ====================
  registrationRequests: router({
    // Public endpoint for submitting registration request
    submit: publicProcedure.input(
      z2.object({
        fullName: z2.string().min(2, "Name must be at least 2 characters"),
        email: z2.string().email("Invalid email address"),
        organization: z2.string().optional(),
        position: z2.string().optional(),
        reason: z2.string().optional()
      })
    ).mutation(async ({ input }) => {
      const result = await createRegistrationRequest(input);
      try {
        const { notifyNewRegistrationRequest: notifyNewRegistrationRequest2 } = await Promise.resolve().then(() => (init_telegram(), telegram_exports));
        await notifyNewRegistrationRequest2(input);
      } catch (error) {
        console.error("Failed to send Telegram notification:", error);
      }
      return { success: true, id: Number(result[0].insertId) };
    }),
    // Admin endpoints
    getAll: adminProcedure2.query(async () => {
      return await getAllRegistrationRequests();
    }),
    getPending: adminProcedure2.query(async () => {
      return await getPendingRegistrationRequests();
    }),
    approve: adminProcedure2.input(
      z2.object({
        requestId: z2.number(),
        username: z2.string(),
        password: z2.string(),
        role: z2.enum(["admin", "viewer"]).default("viewer")
      })
    ).mutation(async ({ input, ctx }) => {
      const { requestId, username, password, role } = input;
      const result = await approveRegistrationRequest(
        requestId,
        ctx.user.id,
        username,
        password,
        role
      );
      return result;
    }),
    reject: adminProcedure2.input(
      z2.object({
        requestId: z2.number(),
        reason: z2.string().optional()
      })
    ).mutation(async ({ input, ctx }) => {
      await rejectRegistrationRequest(input.requestId, ctx.user.id, input.reason);
      return { success: true };
    }),
    delete: adminProcedure2.input(z2.number()).mutation(async ({ input }) => {
      await deleteRegistrationRequest(input);
      return { success: true };
    })
  })
});

// server/_core/context.ts
async function createContext(opts) {
  let user = null;
  try {
    user = await sdk.authenticateRequest(opts.req);
  } catch (error) {
    user = null;
  }
  return {
    req: opts.req,
    res: opts.res,
    user
  };
}

// server/_core/vite.ts
import express from "express";
import fs2 from "fs";
import { nanoid } from "nanoid";
import path2 from "path";
import { createServer as createViteServer } from "vite";

// vite.config.ts
import { jsxLocPlugin } from "@builder.io/vite-plugin-jsx-loc";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";
import { vitePluginManusRuntime } from "vite-plugin-manus-runtime";
var PROJECT_ROOT = process.cwd();
var LOG_DIR = path.join(PROJECT_ROOT, ".manus-logs");
var MAX_LOG_SIZE_BYTES = 1 * 1024 * 1024;
var TRIM_TARGET_BYTES = Math.floor(MAX_LOG_SIZE_BYTES * 0.6);
function ensureLogDir() {
  if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
  }
}
function trimLogFile(logPath, maxSize) {
  try {
    if (!fs.existsSync(logPath) || fs.statSync(logPath).size <= maxSize) {
      return;
    }
    const lines = fs.readFileSync(logPath, "utf-8").split("\n");
    const keptLines = [];
    let keptBytes = 0;
    const targetSize = TRIM_TARGET_BYTES;
    for (let i = lines.length - 1; i >= 0; i--) {
      const lineBytes = Buffer.byteLength(`${lines[i]}
`, "utf-8");
      if (keptBytes + lineBytes > targetSize) break;
      keptLines.unshift(lines[i]);
      keptBytes += lineBytes;
    }
    fs.writeFileSync(logPath, keptLines.join("\n"), "utf-8");
  } catch {
  }
}
function writeToLogFile(source, entries) {
  if (entries.length === 0) return;
  ensureLogDir();
  const logPath = path.join(LOG_DIR, `${source}.log`);
  const lines = entries.map((entry) => {
    const ts = (/* @__PURE__ */ new Date()).toISOString();
    return `[${ts}] ${JSON.stringify(entry)}`;
  });
  fs.appendFileSync(logPath, `${lines.join("\n")}
`, "utf-8");
  trimLogFile(logPath, MAX_LOG_SIZE_BYTES);
}
function vitePluginManusDebugCollector() {
  return {
    name: "manus-debug-collector",
    transformIndexHtml(html) {
      if (process.env.NODE_ENV === "production") {
        return html;
      }
      return {
        html,
        tags: [
          {
            tag: "script",
            attrs: {
              src: "/__manus__/debug-collector.js",
              defer: true
            },
            injectTo: "head"
          }
        ]
      };
    },
    configureServer(server) {
      server.middlewares.use("/__manus__/logs", (req, res, next) => {
        if (req.method !== "POST") {
          return next();
        }
        const handlePayload = (payload) => {
          if (payload.consoleLogs?.length > 0) {
            writeToLogFile("browserConsole", payload.consoleLogs);
          }
          if (payload.networkRequests?.length > 0) {
            writeToLogFile("networkRequests", payload.networkRequests);
          }
          if (payload.sessionEvents?.length > 0) {
            writeToLogFile("sessionReplay", payload.sessionEvents);
          }
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ success: true }));
        };
        const reqBody = req.body;
        if (reqBody && typeof reqBody === "object") {
          try {
            handlePayload(reqBody);
          } catch (e) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: false, error: String(e) }));
          }
          return;
        }
        let body = "";
        req.on("data", (chunk) => {
          body += chunk.toString();
        });
        req.on("end", () => {
          try {
            const payload = JSON.parse(body);
            handlePayload(payload);
          } catch (e) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: false, error: String(e) }));
          }
        });
      });
    }
  };
}
var plugins = [react(), tailwindcss(), jsxLocPlugin(), vitePluginManusRuntime(), vitePluginManusDebugCollector()];
var vite_config_default = defineConfig({
  plugins,
  resolve: {
    alias: {
      "@": path.resolve(PROJECT_ROOT, "client", "src"),
      "@shared": path.resolve(PROJECT_ROOT, "shared"),
      "@assets": path.resolve(PROJECT_ROOT, "attached_assets")
    }
  },
  envDir: path.resolve(PROJECT_ROOT),
  root: path.resolve(PROJECT_ROOT, "client"),
  publicDir: path.resolve(PROJECT_ROOT, "client", "public"),
  build: {
    outDir: path.resolve(PROJECT_ROOT, "dist/public"),
    emptyOutDir: true
  },
  server: {
    host: true,
    allowedHosts: [
      ".manuspre.computer",
      ".manus.computer",
      ".manus-asia.computer",
      ".manuscomputer.ai",
      ".manusvm.computer",
      "localhost",
      "127.0.0.1"
    ],
    fs: {
      strict: true,
      deny: ["**/.*"]
    }
  }
});

// server/_core/vite.ts
async function setupVite(app, server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true
  };
  const vite = await createViteServer({
    ...vite_config_default,
    configFile: false,
    server: serverOptions,
    appType: "custom"
  });
  app.use(vite.middlewares);
  app.use("*", async (req, res, next) => {
    const url = req.originalUrl;
    try {
      const clientTemplate = path2.resolve(
        import.meta.dirname,
        "../..",
        "client",
        "index.html"
      );
      let template = await fs2.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e);
      next(e);
    }
  });
}
function serveStatic(app) {
  const distPath = process.env.NODE_ENV === "development" ? path2.resolve(import.meta.dirname, "../..", "dist", "public") : path2.resolve(import.meta.dirname, "public");
  if (!fs2.existsSync(distPath)) {
    console.error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }
  app.use(express.static(distPath));
  app.use("*", (_req, res) => {
    res.sendFile(path2.resolve(distPath, "index.html"));
  });
}

// server/_core/index.ts
function isPortAvailable(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}
async function findAvailablePort(startPort = 3e3) {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}
async function startServer() {
  const app = express2();
  const server = createServer(app);
  app.use(express2.json({ limit: "50mb" }));
  app.use(express2.urlencoded({ limit: "50mb", extended: true }));
  registerOAuthRoutes(app);
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext
    })
  );
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }
  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);
  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }
  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}
startServer().catch(console.error);
