import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { dailyMetrics } from './drizzle/schema.ts';

const conn = await mysql.createConnection(process.env.DATABASE_URL);
const db = drizzle(conn);

const rows = await db.select().from(dailyMetrics);
console.log(`Total records: ${rows.length}`);

if (rows.length > 0) {
  console.log(`\nFirst record: ${rows[0].dataDate}`);
  console.log(`  Planned: ${rows[0].plannedProgress}%`);
  console.log(`  Actual: ${rows[0].actualProgress}%`);
  console.log(`  PQI: ${rows[0].pqi}%`);
  console.log(`  HSEPI: ${rows[0].hsepi}%`);
  
  console.log(`\nLast record: ${rows[rows.length - 1].dataDate}`);
  console.log(`  Planned: ${rows[rows.length - 1].plannedProgress}%`);
  console.log(`  Actual: ${rows[rows.length - 1].actualProgress}%`);
}

await conn.end();
