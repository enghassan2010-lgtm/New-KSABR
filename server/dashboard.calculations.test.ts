import { describe, expect, it } from "vitest";

/**
 * Test automatic date-based calculations for dashboard metrics
 */

function daysBetween(date1: Date, date2: Date): number {
  const oneDay = 24 * 60 * 60 * 1000;
  return Math.round(Math.abs((date2.getTime() - date1.getTime()) / oneDay));
}

function calculateMetrics(startDate: Date, finishDate: Date, dataDate: Date, actualProgress: number, plannedProgress: number) {
  const totalDuration = daysBetween(startDate, finishDate);
  const timeElapsed = daysBetween(startDate, dataDate);
  const timeRemaining = daysBetween(dataDate, finishDate);
  const timePercent = totalDuration > 0 ? (timeElapsed / totalDuration) * 100 : 0;
  const delay = actualProgress - timePercent;
  const delayPercent = delay;
  const variance = actualProgress - plannedProgress;
  
  return {
    totalDuration,
    timeElapsed,
    timeRemaining,
    timePercent,
    delay: Math.round(delay * totalDuration / 100),
    delayPercent,
    variance,
  };
}

describe("Dashboard Date Calculations", () => {
  it("should calculate correct metrics from dates", () => {
    const startDate = new Date("2025-08-01");
    const finishDate = new Date("2027-02-02");
    const dataDate = new Date("2026-01-29");
    const actualProgress = 17.39;
    const plannedProgress = 23.53;

    const metrics = calculateMetrics(startDate, finishDate, dataDate, actualProgress, plannedProgress);

    expect(metrics.totalDuration).toBeGreaterThan(0);
    expect(metrics.timeElapsed).toBeGreaterThan(0);
    expect(metrics.timeRemaining).toBeGreaterThan(0);
    expect(metrics.timeElapsed + metrics.timeRemaining).toBeCloseTo(metrics.totalDuration, 1);
    expect(metrics.timePercent).toBeGreaterThan(0);
    expect(metrics.timePercent).toBeLessThan(100);
    expect(metrics.variance).toBe(actualProgress - plannedProgress);
  });

  it("should calculate delay correctly", () => {
    const startDate = new Date("2025-08-01");
    const finishDate = new Date("2027-02-02");
    const dataDate = new Date("2026-01-29");
    const actualProgress = 17.39;
    const plannedProgress = 23.53;

    const metrics = calculateMetrics(startDate, finishDate, dataDate, actualProgress, plannedProgress);

    // Delay % should be negative when actual progress is behind time progress
    expect(metrics.delayPercent).toBeLessThan(0);
    
    // Delay in days should be proportional to total duration
    expect(Math.abs(metrics.delay)).toBeLessThan(metrics.totalDuration);
  });

  it("should handle exact dates correctly", () => {
    const startDate = new Date("2025-01-01");
    const finishDate = new Date("2025-12-31");
    const dataDate = new Date("2025-07-02"); // Exactly mid-year
    const actualProgress = 50;
    const plannedProgress = 50;

    const metrics = calculateMetrics(startDate, finishDate, dataDate, actualProgress, plannedProgress);

    // Should be roughly 50% through the project
    expect(metrics.timePercent).toBeGreaterThan(48);
    expect(metrics.timePercent).toBeLessThan(52);
    
    // No delay if actual matches time progress
    expect(Math.abs(metrics.delayPercent)).toBeLessThan(5);
  });

  it("should handle project ahead of schedule", () => {
    const startDate = new Date("2025-01-01");
    const finishDate = new Date("2025-12-31");
    const dataDate = new Date("2025-04-01"); // 25% through year
    const actualProgress = 40; // 40% complete
    const plannedProgress = 30;

    const metrics = calculateMetrics(startDate, finishDate, dataDate, actualProgress, plannedProgress);

    // Should show positive delay (ahead of schedule)
    expect(metrics.delayPercent).toBeGreaterThan(0);
    expect(metrics.variance).toBeGreaterThan(0);
  });
});
