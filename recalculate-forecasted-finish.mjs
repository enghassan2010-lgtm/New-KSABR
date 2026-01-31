import Database from "better-sqlite3";

const db = new Database("ksabr.db");

// Project constants
const START_DATE = new Date('2025-08-03');
const ORIGINAL_FINISH = new Date('2027-02-02');
const TOTAL_DURATION = 549; // days

// Get all daily metrics
const metrics = db.prepare(`
  SELECT data_date, planned_progress, actual_progress
  FROM daily_metrics
  ORDER BY data_date
`).all();

console.log(`Processing ${metrics.length} records...`);

let updated = 0;

for (const record of metrics) {
  const plannedProgress = parseFloat(record.planned_progress);
  const actualProgress = parseFloat(record.actual_progress);
  
  // Calculate SPI
  let spi = 1.0;
  if (plannedProgress > 0.5) { // Only calculate if planned progress > 0.5%
    spi = actualProgress / plannedProgress;
  }
  
  // Calculate expected duration based on SPI
  const expectedDuration = Math.round(TOTAL_DURATION / spi);
  
  // Calculate forecasted finish
  const forecastedFinish = new Date(START_DATE);
  forecastedFinish.setDate(forecastedFinish.getDate() + expectedDuration);
  
  // Format as YYYY-MM-DD
  const forecastedFinishStr = forecastedFinish.toISOString().split('T')[0];
  
  // Update database
  db.prepare(`
    UPDATE daily_metrics
    SET forecasted_finish = ?
    WHERE data_date = ?
  `).run(forecastedFinishStr, record.data_date);
  
  updated++;
  
  if (updated % 20 === 0) {
    console.log(`Updated ${updated} records...`);
  }
}

console.log(`\n✅ Successfully updated ${updated} records!`);
console.log(`\nSample results:`);

// Show some examples
const samples = db.prepare(`
  SELECT data_date, planned_progress, actual_progress, forecasted_finish
  FROM daily_metrics
  WHERE data_date IN ('2025-08-03', '2025-09-01', '2025-10-18', '2026-01-23')
  ORDER BY data_date
`).all();

console.table(samples);

db.close();
