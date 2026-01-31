import { getDailyMetricsByDate, getLatestDataDate } from "./server/db.ts";

async function main() {
  console.log("Testing getDailyMetricsByDate('2026-01-23')...");
  const result = await getDailyMetricsByDate('2026-01-23');
  console.log("Result:", result);
  
  console.log("\nTesting getLatestDataDate()...");
  const latest = await getLatestDataDate();
  console.log("Latest date:", latest, typeof latest);
}

main().catch(console.error);
