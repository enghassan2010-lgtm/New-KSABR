import { describe, it, expect, beforeAll } from "vitest";
import * as db from "./db";

describe("Daily Metrics", () => {
  let testDate: string;

  beforeAll(() => {
    // Use a date from the imported data
    testDate = "2026-01-23";
  });

  it("should get latest daily metrics", async () => {
    const latest = await db.getLatestDailyMetrics();
    expect(latest).toBeDefined();
    expect(latest).toHaveProperty("dataDate");
    expect(latest).toHaveProperty("plannedProgress");
    expect(latest).toHaveProperty("actualProgress");
  });

  it("should get daily metrics by date", async () => {
    const metrics = await db.getDailyMetricsByDate(testDate);
    expect(metrics).toBeDefined();
    expect(metrics?.dataDate).toBeDefined();
    // Convert Date to string for comparison
    const dateStr = metrics?.dataDate instanceof Date 
      ? metrics.dataDate.toISOString().split('T')[0]
      : metrics?.dataDate;
    expect(dateStr).toBe(testDate);
  });

  it("should get latest data date", async () => {
    const latestDate = await db.getLatestDataDate();
    expect(latestDate).toBeDefined();
    expect(typeof latestDate).toBe("string");
  });

  it("should upsert daily metrics", async () => {
    const newDate = "2026-01-24";
    const testData = {
      dataDate: newDate,
      plannedProgress: "25.0",
      actualProgress: "18.5",
      executedWorksValue: "25000000",
      pqi: "95.5",
      hsepi: "96.0",
      safeManHours: "270000",
      averageManpower: "180",
    };

    const result = await db.upsertDailyMetrics(testData);
    expect(result).toBeDefined();
    expect(result).toHaveProperty("id");

    // Verify the data was inserted
    const inserted = await db.getDailyMetricsByDate(newDate);
    expect(inserted).toBeDefined();
    // Database stores decimal values with precision, so check if it contains the expected value
    expect(parseFloat(inserted?.plannedProgress || "0")).toBeCloseTo(25.0, 1);
    expect(parseFloat(inserted?.actualProgress || "0")).toBeCloseTo(18.5, 1);
  });
});
