import { int, varchar, mysqlTable, text, timestamp, decimal, date, boolean, mysqlEnum } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").primaryKey().autoincrement(),
  openId: varchar("openId", { length: 64 }).unique(),
  username: varchar("username", { length: 100 }).unique(),
  password: varchar("password", { length: 255 }),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["admin", "viewer"]).default("viewer").notNull(),
  status: mysqlEnum("status", ["pending", "approved", "rejected", "suspended"]).default("approved").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Dashboard metrics - stores STATIC project information only
 * Dynamic/daily data comes from daily_metrics table
 */
export const dashboardMetrics = mysqlTable("dashboard_metrics", {
  id: int("id").primaryKey().autoincrement(),
  // Static project information
  contractNo: varchar("contract_no", { length: 100 }).notNull(),
  startDate: date("start_date").notNull(),
  originalFinish: date("original_finish").notNull(),
  contractValue: varchar("contract_value", { length: 50 }).default("192504483"),
  contractor: text("contractor").notNull(),
  pmcm: text("pmcm").notNull(),
  pm: varchar("pm", { length: 255 }), // Project Manager
  projectControlLead: varchar("project_control_lead", { length: 255 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type DashboardMetrics = typeof dashboardMetrics.$inferSelect;
export type InsertDashboardMetrics = typeof dashboardMetrics.$inferInsert;

/**
 * Daily Metrics - stores historical daily project metrics
 */
export const dailyMetrics = mysqlTable("daily_metrics", {
  id: int("id").primaryKey().autoincrement(),
  dataDate: date("data_date").notNull().unique(), // Unique date for each record
  forecastedFinish: date("forecasted_finish"),
  plannedProgress: decimal("planned_progress", { precision: 7, scale: 4 }).notNull(), // percentage with 4 decimals
  actualProgress: decimal("actual_progress", { precision: 7, scale: 4 }).notNull(), // percentage with 4 decimals
  executedWorksValue: varchar("executed_works_value", { length: 50 }),
  pqi: decimal("pqi", { precision: 5, scale: 2 }), // Project Quality Index
  hsepi: decimal("hsepi", { precision: 5, scale: 2 }), // HSE Performance Index
  safeManHours: varchar("safe_man_hours", { length: 50 }),
  averageManpower: varchar("average_manpower", { length: 50 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type DailyMetrics = typeof dailyMetrics.$inferSelect;
export type InsertDailyMetrics = typeof dailyMetrics.$inferInsert;

/**
 * Reports - stores all project reports
 */
export const reports = mysqlTable("reports", {
  id: int("id").primaryKey().autoincrement(),
  reportType: mysqlEnum("report_type", ["daily", "bidaily", "weekly", "monthly"]).notNull(),
  reportDate: date("report_date").notNull(),
  dayNumber: int("day_number"),
  preparedBy: varchar("prepared_by", { length: 255 }),
  pdfUrl: text("pdf_url"),
  pdfKey: text("pdf_key"),
  notes: text("notes"),
  uploadedBy: int("uploaded_by").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type Report = typeof reports.$inferSelect;
export type InsertReport = typeof reports.$inferInsert;

/**
 * Meetings - stores all meeting records
 */
export const meetings = mysqlTable("meetings", {
  id: int("id").primaryKey().autoincrement(),
  meetingType: mysqlEnum("meeting_type", [
    "hse",
    "quality",
    "traffic",
    "interface",
    "engineering",
    "material_procurement",
    "construction",
    "progress",
    "progress_recovery"
  ]).notNull(),
  meetingNumber: int("meeting_number"),
  meetingDate: date("meeting_date").notNull(),
  meetingOwner: varchar("meeting_owner", { length: 255 }),
  minutesPdfUrl: text("minutes_pdf_url"),
  minutesPdfKey: text("minutes_pdf_key"),
  notes: text("notes"),
  status: mysqlEnum("status", ["scheduled", "completed", "cancelled"]).default("scheduled").notNull(),
  uploadedBy: int("uploaded_by").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type Meeting = typeof meetings.$inferSelect;
export type InsertMeeting = typeof meetings.$inferInsert;

/**
 * Issues - stores project issues and problems
 */
export const issues = mysqlTable("issues", {
  id: int("id").primaryKey().autoincrement(),
  issueId: varchar("issue_id", { length: 50 }).notNull().unique(),
  description: text("description").notNull(),
  owner: varchar("owner", { length: 255 }),
  dueDate: date("due_date"),
  priority: mysqlEnum("priority", ["low", "medium", "high"]).default("medium").notNull(),
  status: mysqlEnum("issue_status", ["open", "in_progress", "on_hold", "closed"]).default("open").notNull(),
  attachmentUrl: text("attachment_url"),
  attachmentKey: text("attachment_key"),
  relatedWeeklyReportProgress: int("related_weekly_report_progress"),
  relatedMonthlyReportSummary: text("related_monthly_report_summary"),
  daysOverdue: int("days_overdue").default(0),
  isOverdue: boolean("is_overdue").default(false),
  createdBy: int("created_by").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type Issue = typeof issues.$inferSelect;
export type InsertIssue = typeof issues.$inferInsert;

/**
 * Progress Milestones - tracks project milestones and progress
 */
export const progressMilestones = mysqlTable("progress_milestones", {
  id: int("id").primaryKey().autoincrement(),
  areaRampStage: varchar("area_ramp_stage", { length: 255 }).notNull(),
  plannedPercent: decimal("planned_percent", { precision: 5, scale: 2 }).notNull(),
  actualPercent: decimal("actual_percent", { precision: 5, scale: 2 }).notNull(),
  variancePercent: decimal("variance_percent", { precision: 5, scale: 2 }).notNull(),
  remarks: text("remarks"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type ProgressMilestone = typeof progressMilestones.$inferSelect;
export type InsertProgressMilestone = typeof progressMilestones.$inferInsert;

/**
 * Project Trackers - stores various project tracker information
 */
export const projectTrackers = mysqlTable("project_trackers", {
  id: int("id").primaryKey().autoincrement(),
  trackerType: mysqlEnum("tracker_type", [
    "budget",
    "permits",
    "traffic_diversion",
    "clashes_interface",
    "engineering",
    "procurement"
  ]).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  assignee: varchar("assignee", { length: 255 }),
  status: mysqlEnum("tracker_status", ["todo", "in_progress", "done"]).default("todo").notNull(),
  notes: text("notes"),
  attachmentUrl: text("attachment_url"),
  attachmentKey: text("attachment_key"),
  attachmentSummary: text("attachment_summary"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type ProjectTracker = typeof projectTrackers.$inferSelect;
export type InsertProjectTracker = typeof projectTrackers.$inferInsert;

/**
 * Report Calendar - stores calendar view for reporting
 */
export const reportCalendar = mysqlTable("report_calendar", {
  id: int("id").primaryKey().autoincrement(),
  calendarDate: date("calendar_date").notNull().unique(),
  hasReport: boolean("has_report").default(false).notNull(),
  reportId: int("report_id"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type ReportCalendar = typeof reportCalendar.$inferSelect;
export type InsertReportCalendar = typeof reportCalendar.$inferInsert;

/**
 * User Registration Requests - stores pending user registration requests
 */
export const userRegistrationRequests = mysqlTable("user_registration_requests", {
  id: int("id").primaryKey().autoincrement(),
  fullName: varchar("full_name", { length: 255 }).notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  organization: varchar("organization", { length: 255 }),
  position: varchar("position", { length: 255 }),
  reason: text("reason"),
  status: mysqlEnum("request_status", ["pending", "approved", "rejected"]).default("pending").notNull(),
  reviewedBy: int("reviewed_by"),
  reviewedAt: timestamp("reviewed_at"),
  rejectionReason: text("rejection_reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type UserRegistrationRequest = typeof userRegistrationRequests.$inferSelect;
export type InsertUserRegistrationRequest = typeof userRegistrationRequests.$inferInsert;
