import { describe, expect, it } from "vitest";

/**
 * Test forecasted finish date delay calculations
 */

function daysBetween(date1: Date, date2: Date): number {
  const oneDay = 24 * 60 * 60 * 1000;
  return Math.round(Math.abs((date2.getTime() - date1.getTime()) / oneDay));
}

function calculateDelay(originalFinish: Date, forecastedFinish: Date, totalDuration: number) {
  const delayDays = daysBetween(originalFinish, forecastedFinish);
  let finalDelayDays = delayDays;
  let delayPercent = 0;
  
  if (forecastedFinish > originalFinish) {
    // Project is delayed
    delayPercent = totalDuration > 0 ? (delayDays / totalDuration) * 100 : 0;
  } else {
    // Project is ahead of schedule
    finalDelayDays = -delayDays;
    delayPercent = totalDuration > 0 ? (finalDelayDays / totalDuration) * 100 : 0;
  }
  
  return { delayDays: finalDelayDays, delayPercent };
}

describe("Forecasted Finish Delay Calculations", () => {
  it("should calculate positive delay when forecasted is after original", () => {
    const originalFinish = new Date("2027-02-02");
    const forecastedFinish = new Date("2027-04-12"); // 69 days later
    const totalDuration = 549; // Total project duration

    const result = calculateDelay(originalFinish, forecastedFinish, totalDuration);

    expect(result.delayDays).toBeGreaterThan(0);
    expect(result.delayDays).toBeCloseTo(69, 1);
    expect(result.delayPercent).toBeGreaterThan(0);
    expect(result.delayPercent).toBeCloseTo(12.57, 1); // (69/549)*100
  });

  it("should calculate negative delay when forecasted is before original", () => {
    const originalFinish = new Date("2027-02-02");
    const forecastedFinish = new Date("2027-01-15"); // 18 days earlier
    const totalDuration = 549;

    const result = calculateDelay(originalFinish, forecastedFinish, totalDuration);

    expect(result.delayDays).toBeLessThan(0);
    expect(Math.abs(result.delayDays)).toBeCloseTo(18, 1);
    expect(result.delayPercent).toBeLessThan(0);
  });

  it("should calculate zero delay when forecasted equals original", () => {
    const originalFinish = new Date("2027-02-02");
    const forecastedFinish = new Date("2027-02-02");
    const totalDuration = 549;

    const result = calculateDelay(originalFinish, forecastedFinish, totalDuration);

    expect(Math.abs(result.delayDays)).toBe(0);
    expect(Math.abs(result.delayPercent)).toBe(0);
  });

  it("should handle large delays correctly", () => {
    const originalFinish = new Date("2027-02-02");
    const forecastedFinish = new Date("2028-02-02"); // ~365 days later
    const totalDuration = 549;

    const result = calculateDelay(originalFinish, forecastedFinish, totalDuration);

    expect(result.delayDays).toBeGreaterThan(300);
    expect(result.delayPercent).toBeGreaterThan(50); // More than 50% delay
  });

  it("should calculate delay percentage relative to total duration", () => {
    const originalFinish = new Date("2027-02-02");
    const forecastedFinish = new Date("2027-03-02"); // ~28 days later
    const totalDuration = 280; // Shorter project

    const result = calculateDelay(originalFinish, forecastedFinish, totalDuration);

    // 28 days delay on 280 day project = 10%
    expect(result.delayPercent).toBeCloseTo(10, 0);
  });
});
