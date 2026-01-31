import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { dailyMetrics } from './drizzle/schema.ts';
import XLSX from 'xlsx';

// Read environment variables
const DATABASE_URL = process.env.DATABASE_URL || 'mysql://ksabr_user:ksabr_pass@localhost:3306/ksabr_db';

// Create database connection
const connection = await mysql.createConnection(DATABASE_URL);
const db = drizzle(connection, { mode: 'default' });

console.log('📊 Starting daily metrics import...\n');

// Read Excel file
const filePath = '/home/ubuntu/upload/Dailymetrics-2026-01-23-REV1.xlsx';
const workbook = XLSX.readFile(filePath);
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];
const data = XLSX.utils.sheet_to_json(worksheet);

console.log(`📁 Found ${data.length} rows in Excel file\n`);

// Clear existing data
console.log('🗑️  Clearing existing daily metrics...');
await connection.query('DELETE FROM daily_metrics');
console.log('✅ Existing data cleared\n');

// Import data
console.log('📥 Importing daily metrics...');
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
    let forecastedFinish = null;
    if (row['Forecasted Finish Date']) {
      if (typeof row['Forecasted Finish Date'] === 'number') {
        const excelEpoch = new Date(1899, 11, 30);
        forecastedFinish = new Date(excelEpoch.getTime() + row['Forecasted Finish Date'] * 86400000);
      } else {
        forecastedFinish = new Date(row['Forecasted Finish Date']);
      }
    }

    // Convert percentages (they come as decimals from Excel)
    const plannedProgress = row['Planned Progess (%)'] * 100;
    const actualProgress = row['Actual Progess (%)'] * 100;

    await db.insert(dailyMetrics).values({
      dataDate: dataDate.toISOString().split('T')[0],
      plannedProgress: String(plannedProgress.toFixed(4)),
      actualProgress: String(actualProgress.toFixed(4)),
      executedWorksValue: String(row[' Executed Work Value (SAR) '] || row['Executed Work Value (SAR)'] || 0),
      pqi: String(row['PQI - Project Quality Index (%)'] || 0),
      hsepi: String(row['HSEPI - HSE Performance Index (%)'] || 0),
      safeManHours: String(row['Safe Man Hours (ITD)'] || 0),
      averageManpower: String(row['Average Manpower'] || 0),
      forecastedFinish: forecastedFinish ? forecastedFinish.toISOString().split('T')[0] : null,
    });

    imported++;
    
    // Progress indicator
    if (imported % 20 === 0) {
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
const [result] = await connection.query('SELECT COUNT(*) as count FROM daily_metrics');
console.log(`\n🔍 Verification: Database now contains ${result[0].count} records`);

// Show date range
const [firstRecord] = await connection.query('SELECT data_date FROM daily_metrics ORDER BY data_date ASC LIMIT 1');
const [lastRecord] = await connection.query('SELECT data_date FROM daily_metrics ORDER BY data_date DESC LIMIT 1');

if (firstRecord.length > 0 && lastRecord.length > 0) {
  console.log(`\n📅 Date range:`);
  console.log(`   First: ${firstRecord[0].data_date}`);
  console.log(`   Last: ${lastRecord[0].data_date}`);
}

await connection.end();
console.log('\n✨ Done!');
