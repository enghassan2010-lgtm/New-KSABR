import { eq, desc, and, gte, lte, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import {
  InsertUser,
  users,
  dashboardMetrics,
  InsertDashboardMetrics,
  reports,
  InsertReport,
  meetings,
  InsertMeeting,
  issues,
  InsertIssue,
  progressMilestones,
  InsertProgressMilestone,
  projectTrackers,
  InsertProjectTracker,
  reportCalendar,
  InsertReportCalendar,
  dailyMetrics,
  InsertDailyMetrics,
  userRegistrationRequests,
  InsertUserRegistrationRequest,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db) {
    try {
      // Use DATABASE_URL if available, otherwise use default Hostinger MySQL config
      const connectionString = process.env.DATABASE_URL || 
        "mysql://u211145084_hassan:Monmon%407488@localhost:3306/u211145084_hassan";
      
      console.log('[Database] DATABASE_URL from env:', process.env.DATABASE_URL ? 'SET' : 'NOT SET');
      console.log('[Database] Using connection string:', connectionString.replace(/:[^:@]+@/, ':****@'));
      
      const connection = await mysql.createConnection(connectionString);
      _db = drizzle(connection);
      console.log("[Database] Connected successfully to", connectionString.replace(/:[^:@]+@/, ':****@'));
    } catch (error) {
      console.error("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ==================== USER MANAGEMENT ====================

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onConflictDoUpdate({
      target: users.openId,
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getAllUsers() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(users).orderBy(desc(users.createdAt));
}

// ==================== DASHBOARD METRICS ====================

export async function getLatestDashboardMetrics() {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(dashboardMetrics).orderBy(desc(dashboardMetrics.updatedAt)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function createDashboardMetrics(data: InsertDashboardMetrics) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(dashboardMetrics).values(data);
  return result;
}

export async function updateDashboardMetrics(id: number, data: Partial<InsertDashboardMetrics>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(dashboardMetrics).set(data).where(eq(dashboardMetrics.id, id));
}

// ==================== DAILY METRICS ====================

export async function getLatestDailyMetrics() {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(dailyMetrics).orderBy(desc(dailyMetrics.dataDate)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getAllDailyMetrics() {
  const db = await getDb();
  if (!db) return [];
  const result = await db.select().from(dailyMetrics).orderBy(desc(dailyMetrics.dataDate));
  // Format dates as strings for frontend
  return result.map(metric => ({
    ...metric,
    dataDate: metric.dataDate instanceof Date 
      ? metric.dataDate.toISOString().split('T')[0] 
      : metric.dataDate,
    forecastedFinish: metric.forecastedFinish instanceof Date 
      ? metric.forecastedFinish.toISOString().split('T')[0] 
      : metric.forecastedFinish,
  }));
}

export async function getDailyMetricsByDate(date: string) {
  console.log('[getDailyMetricsByDate] Called with date:', date);
  const db = await getDb();
  if (!db) {
    console.log('[getDailyMetricsByDate] Database not available');
    return null;
  }
  
  // Convert input to YYYY-MM-DD string format for comparison
  const dateStr = typeof date === 'string' ? date : date.toISOString().split('T')[0];
  console.log('[getDailyMetricsByDate] Searching for date string:', dateStr);
  
  // Use string comparison to match database format
  const result = await db.select().from(dailyMetrics)
    .where(eq(dailyMetrics.dataDate, dateStr))
    .limit(1);
  console.log('[getDailyMetricsByDate] Result:', result.length > 0 ? 'Found' : 'Not found');
  return result.length > 0 ? result[0] : null;
}

export async function upsertDailyMetrics(data: InsertDailyMetrics) {
  console.log('[upsertDailyMetrics] Called with data:', data);
  try {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Check if record exists for this date
  const dateStr = typeof data.dataDate === 'string' ? data.dataDate : data.dataDate.toISOString().split('T')[0];
  console.log('[upsertDailyMetrics] Checking for existing record with date:', dateStr);
  const existing = await getDailyMetricsByDate(dateStr);
  
  if (existing) {
    console.log('[upsertDailyMetrics] Existing record found, updating...');
    // Update existing record - use the existing record's ID
    // IMPORTANT: Do NOT include dataDate in update as it's UNIQUE and used for WHERE clause
    const { id, createdAt, updatedAt, dataDate, ...updateData } = data as any;
    
    // Convert Date objects to strings and remove undefined values
    const cleanData: any = {};
    for (const [key, value] of Object.entries(updateData)) {
      if (value !== undefined) {
        // Convert Date objects to YYYY-MM-DD strings
        if (value instanceof Date) {
          cleanData[key] = value.toISOString().split('T')[0];
        } else {
          cleanData[key] = value;
        }
      }
    }
    console.log('[upsertDailyMetrics] Clean data to update:', cleanData);
    
    await db.update(dailyMetrics)
      .set(cleanData)
      .where(eq(dailyMetrics.id, existing.id));
    console.log('[upsertDailyMetrics] Update successful!');
    return { id: existing.id, isNew: false };
  } else {
    // Insert new record
    // Note: MySQL doesn't support .returning(), so we insert and then query for the new record
    // Convert Date objects to strings to avoid timezone issues
    const insertData = {
      ...data,
      dataDate: data.dataDate instanceof Date ? data.dataDate.toISOString().split('T')[0] : data.dataDate,
      forecastedFinish: data.forecastedFinish instanceof Date ? data.forecastedFinish.toISOString().split('T')[0] : data.forecastedFinish,
    } as any;
    console.log('[upsertDailyMetrics] Inserting data:', insertData);
    await db.insert(dailyMetrics).values(insertData);
    
    // Get the newly inserted record by dataDate (which is unique)
    const dateStr = typeof data.dataDate === 'string' ? data.dataDate : data.dataDate.toISOString().split('T')[0];
    const newRecord = await getDailyMetricsByDate(dateStr);
    
    if (!newRecord) {
      throw new Error('Failed to retrieve newly inserted record');
    }
    
    console.log('[upsertDailyMetrics] Insert successful! New record ID:', newRecord.id);
    return { id: newRecord.id, isNew: true };
  }
  } catch (error) {
    console.error('[upsertDailyMetrics] ERROR:', error);
    throw error;
  }
}

export async function deleteDailyMetrics(id: number) {
  console.log('[deleteDailyMetrics] Deleting daily metric with id:', id);
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(dailyMetrics).where(eq(dailyMetrics.id, id));
  console.log('[deleteDailyMetrics] Delete successful!');
}

export async function getLatestDataDate(): Promise<string | null> {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select({ dataDate: dailyMetrics.dataDate })
    .from(dailyMetrics)
    .orderBy(desc(dailyMetrics.dataDate))
    .limit(1);
  if (result.length === 0) return null;
  const date = result[0].dataDate;
  // Convert Date to YYYY-MM-DD string
  return date instanceof Date ? date.toISOString().split('T')[0] : String(date);
}

// ==================== REPORTS ====================

export async function getAllReports() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(reports).orderBy(desc(reports.reportDate));
}

export async function getReportsByType(reportType: string) {
  const db = await getDb();
  if (!db) return [];
  return await db
    .select()
    .from(reports)
    .where(eq(reports.reportType, reportType as any))
    .orderBy(desc(reports.reportDate));
}

export async function getReportsByDateRange(startDate: string, endDate: string) {
  const db = await getDb();
  if (!db) return [];
  return await db
    .select()
    .from(reports)
    .where(sql`${reports.reportDate} >= ${startDate} AND ${reports.reportDate} <= ${endDate}`)
    .orderBy(desc(reports.reportDate));
}

export async function createReport(data: InsertReport) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(reports).values(data);
  return result;
}

export async function deleteReport(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(reports).where(eq(reports.id, id));
}

// ==================== MEETINGS ====================

export async function getAllMeetings() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(meetings).orderBy(desc(meetings.meetingDate));
}

export async function getMeetingsByType(meetingType: string) {
  const db = await getDb();
  if (!db) return [];
  return await db
    .select()
    .from(meetings)
    .where(eq(meetings.meetingType, meetingType as any))
    .orderBy(desc(meetings.meetingDate));
}

export async function createMeeting(data: InsertMeeting) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(meetings).values(data);
  return result;
}

export async function updateMeeting(id: number, data: Partial<InsertMeeting>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(meetings).set(data).where(eq(meetings.id, id));
}

export async function deleteMeeting(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(meetings).where(eq(meetings.id, id));
}

// ==================== ISSUES ====================

export async function getAllIssues() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(issues).orderBy(desc(issues.createdAt));
}

export async function getIssuesByStatus(status: string) {
  const db = await getDb();
  if (!db) return [];
  return await db
    .select()
    .from(issues)
    .where(eq(issues.status, status as any))
    .orderBy(desc(issues.createdAt));
}

export async function createIssue(data: InsertIssue) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(issues).values(data);
  return result;
}

export async function updateIssue(id: number, data: Partial<InsertIssue>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(issues).set(data).where(eq(issues.id, id));
}

export async function deleteIssue(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(issues).where(eq(issues.id, id));
}

// ==================== PROGRESS MILESTONES ====================

export async function getAllProgressMilestones() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(progressMilestones).orderBy(desc(progressMilestones.createdAt));
}

export async function createProgressMilestone(data: InsertProgressMilestone) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(progressMilestones).values(data);
  return result;
}

export async function updateProgressMilestone(id: number, data: Partial<InsertProgressMilestone>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(progressMilestones).set(data).where(eq(progressMilestones.id, id));
}

export async function deleteProgressMilestone(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(progressMilestones).where(eq(progressMilestones.id, id));
}

// ==================== PROJECT TRACKERS ====================

export async function getAllProjectTrackers() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(projectTrackers).orderBy(desc(projectTrackers.createdAt));
}

export async function getProjectTrackersByType(trackerType: string) {
  const db = await getDb();
  if (!db) return [];
  return await db
    .select()
    .from(projectTrackers)
    .where(eq(projectTrackers.trackerType, trackerType as any))
    .orderBy(desc(projectTrackers.createdAt));
}

export async function createProjectTracker(data: InsertProjectTracker) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(projectTrackers).values(data);
  return result;
}

export async function updateProjectTracker(id: number, data: Partial<InsertProjectTracker>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(projectTrackers).set(data).where(eq(projectTrackers.id, id));
}

export async function deleteProjectTracker(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(projectTrackers).where(eq(projectTrackers.id, id));
}

// ==================== REPORT CALENDAR ====================

export async function getReportCalendar(year: number, month: number) {
  const db = await getDb();
  if (!db) return [];
  const startDate = `${year}-${String(month).padStart(2, "0")}-01`;
  const endDate = `${year}-${String(month).padStart(2, "0")}-31`;
  return await db
    .select()
    .from(reportCalendar)
    .where(sql`${reportCalendar.calendarDate} >= ${startDate} AND ${reportCalendar.calendarDate} <= ${endDate}`)
    .orderBy(reportCalendar.calendarDate);
}

export async function upsertReportCalendar(data: InsertReportCalendar) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db
    .insert(reportCalendar)
    .values(data)
    .onDuplicateKeyUpdate({
      set: {
        hasReport: data.hasReport,
        reportId: data.reportId,
        notes: data.notes,
      },
    });
}

// ==================== REGISTRATION REQUESTS ====================

export async function createRegistrationRequest(data: InsertUserRegistrationRequest) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(userRegistrationRequests).values(data);
  return result;
}

export async function getAllRegistrationRequests() {
  const db = await getDb();
  if (!db) return [];
  return await db
    .select()
    .from(userRegistrationRequests)
    .orderBy(desc(userRegistrationRequests.createdAt));
}

export async function getPendingRegistrationRequests() {
  const db = await getDb();
  if (!db) return [];
  return await db
    .select()
    .from(userRegistrationRequests)
    .where(eq(userRegistrationRequests.status, "pending"))
    .orderBy(desc(userRegistrationRequests.createdAt));
}

export async function approveRegistrationRequest(
  requestId: number,
  reviewedBy: number,
  username: string,
  password: string,
  role: "admin" | "viewer"
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Get the request
  const [request] = await db
    .select()
    .from(userRegistrationRequests)
    .where(eq(userRegistrationRequests.id, requestId));

  if (!request) {
    throw new Error("Registration request not found");
  }

  if (request.status !== "pending") {
    throw new Error("Request has already been processed");
  }

  // Import bcrypt for password hashing
  const bcrypt = await import("bcryptjs");
  const hashedPassword = await bcrypt.hash(password, 10);

  // Create user account
  await db.insert(users).values({
    username,
    password: hashedPassword,
    name: request.fullName,
    email: request.email,
    role,
    status: "approved",
    loginMethod: "local",
  });

  // Update request status
  await db
    .update(userRegistrationRequests)
    .set({
      status: "approved",
      reviewedBy,
      reviewedAt: new Date(),
    })
    .where(eq(userRegistrationRequests.id, requestId));

  return { success: true, username };
}

export async function rejectRegistrationRequest(
  requestId: number,
  reviewedBy: number,
  reason?: string
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db
    .update(userRegistrationRequests)
    .set({
      status: "rejected",
      reviewedBy,
      reviewedAt: new Date(),
      rejectionReason: reason,
    })
    .where(eq(userRegistrationRequests.id, requestId));
}

export async function deleteRegistrationRequest(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(userRegistrationRequests).where(eq(userRegistrationRequests.id, id));
}
