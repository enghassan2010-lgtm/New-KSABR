import { integer, varchar, pgTable, text, timestamp, decimal, date, boolean, pgEnum } from "drizzle-orm/pg-core";

/**
 * Core user table backing auth flow.
 */
export const roleEnum = pgEnum("role", ["admin", "viewer"]);
export const statusEnum = pgEnum("status", ["pending", "approved", "rejected", "suspended"]);

export const users = pgTable("users", {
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
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Dashboard metrics - stores the executive dashboard KPIs
 */
export const dashboardMetrics = pgTable("dashboard_metrics", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  // User inputs only - calculations done in frontend/backend
  contractNo: varchar("contract_no", { length: 100 }).notNull(),
  startDate: date("start_date").notNull(),
  originalFinish: date("original_finish").notNull(),
  forecastedFinish: date("forecasted_finish"),
  plannedProgress: decimal("planned_progress", { precision: 5, scale: 2 }).notNull(), // percentage
  actualProgress: decimal("actual_progress", { precision: 5, scale: 2 }).notNull(), // percentage
  contractor: text("contractor").notNull(),
  pmcm: text("pmcm").notNull(),
  projectDescription: text("project_description"),
  projectControlLead: varchar("project_control_lead", { length: 255 }),
  reportTime: varchar("report_time", { length: 50 }),
  // Financial fields
  contractValue: varchar("contract_value", { length: 50 }).default("192504483"),
  executedWorksValue: varchar("executed_works_value", { length: 50 }).default("24244027"),
  // Performance indicators (manual input)
  pqi: decimal("pqi", { precision: 5, scale: 2 }), // Project Quality Index
  hsepi: decimal("hsepi", { precision: 5, scale: 2 }), // HSE Performance Index
  // HSE metrics
  safeManHours: varchar("safe_man_hours", { length: 50 }),
  averageManpower: varchar("average_manpower", { length: 50 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type DashboardMetrics = typeof dashboardMetrics.$inferSelect;
export type InsertDashboardMetrics = typeof dashboardMetrics.$inferInsert;

/**
 * Daily Metrics - stores historical daily project metrics
 */
export const dailyMetrics = pgTable("daily_metrics", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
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

export const reportTypeEnum = pgEnum("report_type", ["daily", "bidaily", "weekly", "monthly"]);

/**
 * Reports - stores all project reports
 */
export const reports = pgTable("reports", {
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
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type Report = typeof reports.$inferSelect;
export type InsertReport = typeof reports.$inferInsert;

export const meetingTypeEnum = pgEnum("meeting_type", [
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

export const meetingStatusEnum = pgEnum("meeting_status", ["scheduled", "completed", "cancelled"]);

/**
 * Meetings - stores all meeting records
 */
export const meetings = pgTable("meetings", {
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
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type Meeting = typeof meetings.$inferSelect;
export type InsertMeeting = typeof meetings.$inferInsert;

export const priorityEnum = pgEnum("priority", ["low", "medium", "high"]);
export const issueStatusEnum = pgEnum("issue_status", ["open", "in_progress", "on_hold", "closed"]);

/**
 * Issues - stores project issues and problems
 */
export const issues = pgTable("issues", {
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
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type Issue = typeof issues.$inferSelect;
export type InsertIssue = typeof issues.$inferInsert;

/**
 * Progress Milestones - tracks project milestones and progress
 */
export const progressMilestones = pgTable("progress_milestones", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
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

export const trackerTypeEnum = pgEnum("tracker_type", [
  "budget",
  "permits",
  "traffic_diversion",
  "clashes_interface",
  "engineering",
  "procurement"
]);

export const trackerStatusEnum = pgEnum("tracker_status", ["todo", "in_progress", "done"]);

/**
 * Project Trackers - stores various project tracker information
 */
export const projectTrackers = pgTable("project_trackers", {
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
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type ProjectTracker = typeof projectTrackers.$inferSelect;
export type InsertProjectTracker = typeof projectTrackers.$inferInsert;

/**
 * Report Calendar - stores calendar view for reporting
 */
export const reportCalendar = pgTable("report_calendar", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  calendarDate: date("calendar_date").notNull().unique(),
  hasReport: boolean("has_report").default(false).notNull(),
  reportId: integer("report_id"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type ReportCalendar = typeof reportCalendar.$inferSelect;
export type InsertReportCalendar = typeof reportCalendar.$inferInsert;

export const requestStatusEnum = pgEnum("request_status", ["pending", "approved", "rejected"]);

/**
 * User Registration Requests - stores pending user registration requests
 */
export const userRegistrationRequests = pgTable("user_registration_requests", {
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
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type UserRegistrationRequest = typeof userRegistrationRequests.$inferSelect;
export type InsertUserRegistrationRequest = typeof userRegistrationRequests.$inferInsert;
