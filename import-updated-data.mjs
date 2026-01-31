import XLSX from 'xlsx';
import { getDb } from './server/db.ts';
import { dailyMetrics } from './drizzle/schema.ts';

// Helper function to convert Excel date to Date object
function parseExcelDate(excelDate) {
  // If it's a string like "2025-08-03", parse it
  if (typeof excelDate === 'string') {
    const [year, month, day] = excelDate.split('-').map(Number);
    return new Date(year, month - 1, day); // month is 0-indexed
  }
  // If it's an Excel serial number (days since 1900-01-01)
  // Excel's epoch is 1900-01-01, but has a bug treating 1900 as a leap year
  const excelEpoch = new Date(1899, 11, 30); // Dec 30, 1899
  const date = new Date(excelEpoch.getTime() + excelDate * 24 * 60 * 60 * 1000);
  return date;
}

async function importData() {
  console.log('Reading Excel file...');
  const workbook = XLSX.readFile('/home/ubuntu/upload/Dailymetrics-2026-01-23-REV1.xlsx');
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(worksheet);

  console.log(`Found ${data.length} rows`);
  console.log('Sample row:', data[0]);

  const db = await getDb();
  if (!db) {
    console.error('Database not available');
    return;
  }

  let inserted = 0;
  let failed = 0;
  
  for (const row of data) {
    try {
      const dataDate = parseExcelDate(row['Data Date']);
      const forecastedFinish = parseExcelDate(row['Forecasted Finish Date']);
      
      // Convert values to strings, handle null/undefined for executedWorksValue
      const plannedProgress = String(row['Planned Progess (%)']);
      const actualProgress = String(row['Actual Progess (%)']);
      const executedWorksValue = row[' Executed Work Value (SAR) '] ? String(row[' Executed Work Value (SAR) ']) : '0';
      const pqi = String(row['PQI - Project Quality Index (%)']);
      const hsepi = String(row['HSEPI - HSE Performance Index (%)']);
      const safeManHours = String(row['Safe Man Hours (ITD)']);
      const averageManpower = String(row['Average Manpower']);
      
      await db.insert(dailyMetrics).values({
        dataDate,
        forecastedFinish,
        plannedProgress,
        actualProgress,
        executedWorksValue,
        pqi,
        hsepi,
        safeManHours,
        averageManpower,
      });
      
      inserted++;
      if (inserted % 50 === 0) {
        console.log(`Inserted ${inserted} records...`);
      }
    } catch (error) {
      console.error(`Error inserting row for date ${row['Data Date']}:`, error.message);
      failed++;
    }
  }

  console.log(`\nImport complete!`);
  console.log(`Total records inserted: ${inserted}`);
  console.log(`Total records failed: ${failed}`);
}

importData().catch(console.error);
