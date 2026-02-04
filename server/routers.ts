import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import * as db from "./db";
import { storagePut } from "./storage";
import { authenticateUser, createUser, changePassword, getAllUsers, updateUser, deleteUser } from "./auth";

// Admin-only procedure
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Admin access required" });
  }
  return next({ ctx });
});

export const appRouter = router({
  system: systemRouter,
  
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    
    login: publicProcedure
      .input(z.object({ username: z.string(), password: z.string() }))
      .mutation(async ({ input, ctx }) => {
        const result = await authenticateUser(input.username, input.password);
        
        // Set cookie with JWT token
        const cookieOptions = getSessionCookieOptions(ctx.req);
        ctx.res.cookie("auth_token", result.token, {
          ...cookieOptions,
          maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        });
        
        return { success: true, user: result.user };
      }),
    
    register: adminProcedure
      .input(
        z.object({
          username: z.string(),
          password: z.string(),
          name: z.string(),
          email: z.string().optional(),
          role: z.enum(["admin", "viewer"]),
        })
      )
      .mutation(async ({ input }) => {
        return await createUser(input);
      }),
    
    changePassword: protectedProcedure
      .input(
        z.object({
          oldPassword: z.string(),
          newPassword: z.string().min(6, "Password must be at least 6 characters"),
        })
      )
      .mutation(async ({ input, ctx }) => {
        return await changePassword(ctx.user.id, input.oldPassword, input.newPassword);
      }),
    
    getAllUsers: adminProcedure.query(async () => {
      return await getAllUsers();
    }),
    
    updateUser: adminProcedure
      .input(
        z.object({
          userId: z.number(),
          name: z.string().optional(),
          email: z.string().optional(),
          role: z.enum(["admin", "viewer"]).optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { userId, ...data } = input;
        return await updateUser(userId, data);
      }),
    
    deleteUser: adminProcedure
      .input(z.object({ userId: z.number() }))
      .mutation(async ({ input }) => {
        return await deleteUser(input.userId);
      }),

    suspendUser: adminProcedure
      .input(z.object({ userId: z.number() }))
      .mutation(async ({ input }) => {
        return await updateUser(input.userId, { status: "suspended" });
      }),

    activateUser: adminProcedure
      .input(z.object({ userId: z.number() }))
      .mutation(async ({ input }) => {
        return await updateUser(input.userId, { status: "approved" });
      }),
    
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      ctx.res.clearCookie("auth_token", { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ==================== DASHBOARD ====================
  dashboard: router({
    getLatest: publicProcedure.query(async () => {
      return await db.getLatestDashboardMetrics();
    }),

    update: adminProcedure
      .input(
        z.object({
          id: z.number().optional(),
          contractNo: z.string(),
          startDate: z.string(),
          originalFinish: z.string(),
          forecastedFinish: z.string().optional(),
          plannedProgress: z.string(),
          actualProgress: z.string(),
          contractor: z.string(),
          pmcm: z.string(),
          projectDescription: z.string().optional(),
          projectControlLead: z.string().optional(),
          reportTime: z.string().optional(),
          executedWorksValue: z.string().optional(),
          pqi: z.string().optional(),
          hsepi: z.string().optional(),
          safeManHours: z.string().optional(),
          averageManpower: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const data = {
          ...input,
          startDate: new Date(input.startDate),
          originalFinish: new Date(input.originalFinish),
          forecastedFinish: input.forecastedFinish ? new Date(input.forecastedFinish) : null,
        };
        if (input.id) {
          await db.updateDashboardMetrics(input.id, data);
          return { success: true, id: input.id };
        } else {
          const result = await db.createDashboardMetrics(data as any);
          return { success: true, id: Number(result[0].insertId) };
        }
      }),
    
    // Daily metrics procedures
    getLatestDaily: publicProcedure.query(async () => {
      return await db.getLatestDailyMetrics();
    }),
    
    getAllDaily: publicProcedure.query(async () => {
      return await db.getAllDailyMetrics();
    }),
    
    // Get daily metrics by specific date - Fixed for Aug 3rd issue
    getDailyByDate: publicProcedure
      .input(z.object({ date: z.string() }))
      .query(async ({ input }) => {
        return await db.getDailyMetricsByDate(input.date);
      }),
    
    getLatestDataDate: publicProcedure.query(async () => {
      return await db.getLatestDataDate();
    }),
    
    updateDaily: adminProcedure
      .input(
        z.object({
          dataDate: z.string(),
          forecastedFinish: z.string().optional(),
          plannedProgress: z.string(),
          actualProgress: z.string(),
          executedWorksValue: z.string().optional(),
          pqi: z.string().optional(),
          hsepi: z.string().optional(),
          safeManHours: z.string().optional(),
          averageManpower: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        console.log("[updateDaily] Mutation called with input:", input);
        const data = {
          dataDate: new Date(input.dataDate),
          forecastedFinish: input.forecastedFinish ? new Date(input.forecastedFinish) : undefined,
          plannedProgress: parseFloat(input.plannedProgress),
          actualProgress: parseFloat(input.actualProgress),
          executedWorksValue: input.executedWorksValue ? parseFloat(input.executedWorksValue) : undefined,
          pqi: input.pqi ? parseFloat(input.pqi) : undefined,
          hsepi: input.hsepi ? parseFloat(input.hsepi) : undefined,
          safeManHours: input.safeManHours ? parseInt(input.safeManHours) : undefined,
          averageManpower: input.averageManpower ? parseInt(input.averageManpower) : undefined,
        };
        const result = await db.upsertDailyMetrics(data as any);
        return { success: true, ...result };
      }),
    
    deleteDaily: adminProcedure
      .input(z.number())
      .mutation(async ({ input }) => {
        console.log("[deleteDaily] Deleting daily metric with id:", input);
        await db.deleteDailyMetrics(input);
        return { success: true };
      }),
  }),

  // ==================== REPORTS ====================
  reports: router({
    getAll: publicProcedure.query(async () => {
      return await db.getAllReports();
    }),

    getByType: publicProcedure.input(z.string()).query(async ({ input }) => {
      return await db.getReportsByType(input);
    }),

    getByDateRange: publicProcedure
      .input(z.object({ startDate: z.string(), endDate: z.string() }))
      .query(async ({ input }) => {
        return await db.getReportsByDateRange(input.startDate, input.endDate);
      }),

    create: adminProcedure
      .input(
        z.object({
          reportType: z.enum(["daily", "bidaily", "weekly", "monthly"]),
          reportDate: z.string(),
          dayNumber: z.number().optional(),
          preparedBy: z.string().optional(),
          pdfUrl: z.string().optional(),
          pdfKey: z.string().optional(),
          notes: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const result = await db.createReport({
          ...input,
          reportDate: new Date(input.reportDate),
          uploadedBy: ctx.user.id,
        });
        return { success: true, id: Number(result[0].insertId) };
      }),

    delete: adminProcedure.input(z.number()).mutation(async ({ input }) => {
      await db.deleteReport(input);
      return { success: true };
    }),

    uploadPdf: adminProcedure
      .input(
        z.object({
          fileName: z.string(),
          fileData: z.string(), // base64
          contentType: z.string(),
        })
      )
      .mutation(async ({ input }) => {
        const buffer = Buffer.from(input.fileData, "base64");
        const fileKey = `reports/${Date.now()}-${input.fileName}`;
        const { url } = await storagePut(fileKey, buffer, input.contentType);
        return { url, key: fileKey };
      }),
  }),

  // ==================== MEETINGS ====================
  meetings: router({
    getAll: publicProcedure.query(async () => {
      return await db.getAllMeetings();
    }),

    getByType: publicProcedure.input(z.string()).query(async ({ input }) => {
      return await db.getMeetingsByType(input);
    }),

    create: adminProcedure
      .input(
        z.object({
          meetingType: z.enum([
            "hse",
            "quality",
            "traffic",
            "interface",
            "engineering",
            "material_procurement",
            "construction",
            "progress",
            "progress_recovery",
          ]),
          meetingNumber: z.number().optional(),
          meetingDate: z.string(),
          meetingOwner: z.string().optional(),
          minutesPdfUrl: z.string().optional(),
          minutesPdfKey: z.string().optional(),
          notes: z.string().optional(),
          status: z.enum(["scheduled", "completed", "cancelled"]).default("scheduled"),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const result = await db.createMeeting({
          ...input,
          meetingDate: new Date(input.meetingDate),
          uploadedBy: ctx.user.id,
        });
        return { success: true, id: Number(result[0].insertId) };
      }),

    update: adminProcedure
      .input(
        z.object({
          id: z.number(),
          meetingNumber: z.number().optional(),
          meetingDate: z.string().optional(),
          meetingOwner: z.string().optional(),
          minutesPdfUrl: z.string().optional(),
          minutesPdfKey: z.string().optional(),
          notes: z.string().optional(),
          status: z.enum(["scheduled", "completed", "cancelled"]).optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        const updateData: any = data.meetingDate ? { ...data, meetingDate: new Date(data.meetingDate) } : data;
        await db.updateMeeting(id, updateData);
        return { success: true };
      }),

    delete: adminProcedure.input(z.number()).mutation(async ({ input }) => {
      await db.deleteMeeting(input);
      return { success: true };
    }),

    uploadPdf: adminProcedure
      .input(
        z.object({
          fileName: z.string(),
          fileData: z.string(), // base64
          contentType: z.string(),
        })
      )
      .mutation(async ({ input }) => {
        const buffer = Buffer.from(input.fileData, "base64");
        const fileKey = `meetings/${Date.now()}-${input.fileName}`;
        const { url } = await storagePut(fileKey, buffer, input.contentType);
        return { url, key: fileKey };
      }),
  }),

  // ==================== ISSUES ====================
  issues: router({
    getAll: publicProcedure.query(async () => {
      return await db.getAllIssues();
    }),

    getByStatus: publicProcedure.input(z.string()).query(async ({ input }) => {
      return await db.getIssuesByStatus(input);
    }),

    create: adminProcedure
      .input(
        z.object({
          issueId: z.string(),
          description: z.string(),
          owner: z.string().optional(),
          dueDate: z.string().optional(),
          priority: z.enum(["low", "medium", "high"]).default("medium"),
          status: z.enum(["open", "in_progress", "on_hold", "closed"]).default("open"),
          attachmentUrl: z.string().optional(),
          attachmentKey: z.string().optional(),
          relatedWeeklyReportProgress: z.number().optional(),
          relatedMonthlyReportSummary: z.string().optional(),
          daysOverdue: z.number().default(0),
          isOverdue: z.boolean().default(false),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const result = await db.createIssue({
          ...input,
          dueDate: input.dueDate ? new Date(input.dueDate) : undefined,
          createdBy: ctx.user.id,
        });
        return { success: true, id: Number(result[0].insertId) };
      }),

    update: adminProcedure
      .input(
        z.object({
          id: z.number(),
          description: z.string().optional(),
          owner: z.string().optional(),
          dueDate: z.string().optional(),
          priority: z.enum(["low", "medium", "high"]).optional(),
          status: z.enum(["open", "in_progress", "on_hold", "closed"]).optional(),
          attachmentUrl: z.string().optional(),
          attachmentKey: z.string().optional(),
          relatedWeeklyReportProgress: z.number().optional(),
          relatedMonthlyReportSummary: z.string().optional(),
          daysOverdue: z.number().optional(),
          isOverdue: z.boolean().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        const updateData: any = data.dueDate ? { ...data, dueDate: new Date(data.dueDate) } : data;
        await db.updateIssue(id, updateData);
        return { success: true };
      }),

    delete: adminProcedure.input(z.number()).mutation(async ({ input }) => {
      await db.deleteIssue(input);
      return { success: true };
    }),
  }),

  // ==================== PROGRESS ====================
  progress: router({
    getAll: publicProcedure.query(async () => {
      return await db.getAllProgressMilestones();
    }),

    create: adminProcedure
      .input(
        z.object({
          areaRampStage: z.string(),
          plannedPercent: z.string(),
          actualPercent: z.string(),
          variancePercent: z.string(),
          remarks: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const result = await db.createProgressMilestone(input as any);
        return { success: true, id: Number(result[0].insertId) };
      }),

    update: adminProcedure
      .input(
        z.object({
          id: z.number(),
          areaRampStage: z.string().optional(),
          plannedPercent: z.string().optional(),
          actualPercent: z.string().optional(),
          variancePercent: z.string().optional(),
          remarks: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await db.updateProgressMilestone(id, data);
        return { success: true };
      }),

    delete: adminProcedure.input(z.number()).mutation(async ({ input }) => {
      await db.deleteProgressMilestone(input);
      return { success: true };
    }),
  }),

  // ==================== PROJECT TRACKERS ====================
  trackers: router({
    getAll: publicProcedure.query(async () => {
      return await db.getAllProjectTrackers();
    }),

    getByType: publicProcedure.input(z.string()).query(async ({ input }) => {
      return await db.getProjectTrackersByType(input);
    }),

    create: adminProcedure
      .input(
        z.object({
          trackerType: z.enum([
            "budget",
            "permits",
            "traffic_diversion",
            "clashes_interface",
            "engineering",
            "procurement",
          ]),
          name: z.string(),
          assignee: z.string().optional(),
          status: z.enum(["todo", "in_progress", "done"]).default("todo"),
          notes: z.string().optional(),
          attachmentUrl: z.string().optional(),
          attachmentKey: z.string().optional(),
          attachmentSummary: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const result = await db.createProjectTracker(input as any);
        return { success: true, id: Number(result[0].insertId) };
      }),

    update: adminProcedure
      .input(
        z.object({
          id: z.number(),
          name: z.string().optional(),
          assignee: z.string().optional(),
          status: z.enum(["todo", "in_progress", "done"]).optional(),
          notes: z.string().optional(),
          attachmentUrl: z.string().optional(),
          attachmentKey: z.string().optional(),
          attachmentSummary: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await db.updateProjectTracker(id, data);
        return { success: true };
      }),

    delete: adminProcedure.input(z.number()).mutation(async ({ input }) => {
      await db.deleteProjectTracker(input);
      return { success: true };
    }),
  }),

  // ==================== REGISTRATION REQUESTS ====================
  registrationRequests: router({    
    // Public endpoint for submitting registration request
    submit: publicProcedure
      .input(
        z.object({
          fullName: z.string().min(2, "Name must be at least 2 characters"),
          email: z.string().email("Invalid email address"),
          organization: z.string().optional(),
          position: z.string().optional(),
          reason: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        await db.createRegistrationRequest(input);
        
        // Send Telegram notification to admin
        try {
          const { notifyNewRegistrationRequest } = await import('./telegram');
          await notifyNewRegistrationRequest(input);
        } catch (error) {
          console.error('Failed to send Telegram notification:', error);
          // Don't fail the request if notification fails
        }
        
        return { success: true };
      }),

    // Admin endpoints
    getAll: adminProcedure.query(async () => {
      return await db.getAllRegistrationRequests();
    }),

    getPending: adminProcedure.query(async () => {
      return await db.getPendingRegistrationRequests();
    }),

    approve: adminProcedure
      .input(
        z.object({
          requestId: z.number(),
          username: z.string(),
          password: z.string(),
          role: z.enum(["admin", "viewer"]).default("viewer"),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const { requestId, username, password, role } = input;
        const result = await db.approveRegistrationRequest(
          requestId,
          ctx.user.id,
          username,
          password,
          role
        );
        return result;
      }),

    reject: adminProcedure
      .input(
        z.object({
          requestId: z.number(),
          reason: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        await db.rejectRegistrationRequest(input.requestId, ctx.user.id, input.reason);
        return { success: true };
      }),

    delete: adminProcedure.input(z.number()).mutation(async ({ input }) => {
      await db.deleteRegistrationRequest(input);
      return { success: true };
    }),
  }),
});

export type AppRouter = typeof appRouter;
