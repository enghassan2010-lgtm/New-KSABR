import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as schema from './drizzle/schema.ts';
import { dailyMetrics } from './drizzle/schema.ts';
import XLSX from 'xlsx';

// Read environment variables
const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('DATABASE_URL environment variable is not set');
  process.exit(1);
}

// Create database connection
const connection = await mysql.createConnection(DATABASE_URL);
const db = drizzle(connection, { schema, mode: 'default' });

console.log('📊 Starting historical data import...\n');

// Read Excel file
const filePath = '/home/ubuntu/upload/Dashboard-Database-2026-01-23.xlsx';
const workbook = XLSX.readFile(filePath);
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];
const data = XLSX.utils.sheet_to_json(worksheet);

console.log(`📁 Found ${data.length} rows in Excel file`);
console.log(`📅 Date range: ${data[0]['Data Date']} to ${data[data.length - 1]['Data Date']}\n`);

// Clear existing data
console.log('🗑️  Clearing existing data...');
await db.delete(dailyMetrics);
console.log('✅ Existing data cleared\n');

// Import data
console.log('📥 Importing historical data...');
let imported = 0;
let skipped = 0;

for (const row of data) {
  try {
    // Parse date from Excel serial number or date string
    let dataDate;
    if (typeof row['Data Date'] === 'number') {
      // Excel serial date
      const excelEpoch = new Date(1899, 11, 30);
      dataDate = new Date(excelEpoch.getTime() + row['Data Date'] * 86400000);
    } else {
      dataDate = new Date(row['Data Date']);
    }

    // Parse forecasted finish date
    let forecastedFinish;
    if (typeof row['Forecasted Finish Date'] === 'number') {
      const excelEpoch = new Date(1899, 11, 30);
      forecastedFinish = new Date(excelEpoch.getTime() + row['Forecasted Finish Date'] * 86400000);
    } else {
      forecastedFinish = new Date(row['Forecasted Finish Date']);
    }

    await db.insert(dailyMetrics).values({
      dataDate: dataDate.toISOString().split('T')[0],
      plannedProgress: String(row['Planned Progess (%)'] * 100), // Convert to percentage
      actualProgress: String(row['Actual Progess (%)'] * 100),   // Convert to percentage
      executedWorksValue: String(row['Executed Work Value (SAR)']),
      pqi: String(row['PQI - Project Quality Index (%)']),
      hsepi: String(row['HSEPI - HSE Performance Index (%)']),
      safeManHours: String(row['Safe Man Hours (ITD)']),
      averageManpower: String(row['Average Manpower']),
      forecastedFinish: forecastedFinish.toISOString().split('T')[0],
    });

    imported++;
    
    // Progress indicator
    if (imported % 50 === 0) {
      console.log(`  ✓ Imported ${imported} records...`);
    }
  } catch (error) {
    console.error(`  ✗ Error importing row for date ${row['Data Date']}:`, error.message);
    skipped++;
  }
}

console.log(`\n✅ Import completed!`);
console.log(`   📊 Successfully imported: ${imported} records`);
if (skipped > 0) {
  console.log(`   ⚠️  Skipped: ${skipped} records`);
}

// Verify data
const count = await db.select().from(dailyMetrics);
console.log(`\n🔍 Verification: Database now contains ${count.length} records`);

// Show sample data
if (count.length > 0) {
  console.log(`\n📋 Sample records:`);
  console.log(`   First record: ${count[0].dataDate} - Planned: ${count[0].plannedProgress}%, Actual: ${count[0].actualProgress}%`);
  console.log(`   Last record: ${count[count.length - 1].dataDate} - Planned: ${count[count.length - 1].plannedProgress}%, Actual: ${count[count.length - 1].actualProgress}%`);
}

await connection.end();
console.log('\n✨ Done!');
