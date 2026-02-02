import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";
import { users, dashboardMetrics, dailyMetrics } from "../drizzle/schema";

async function seed() {
  const connection = await mysql.createConnection(process.env.DATABASE_URL!);
  const db = drizzle(connection);

  console.log("🌱 Seeding database...");

  // Add admin user
  const hashedPassword = await bcrypt.hash("Xaccah@123", 10);
  
  try {
    await db.insert(users).values({
      username: "admin",
      password: hashedPassword,
      email: "eng.hassan2010@hotmail.com",
      name: "Hassan",
      role: "admin",
      status: "approved",
      loginMethod: "credentials",
    });
    console.log("✅ Admin user created");
  } catch (error) {
    console.log("⚠️  Admin user already exists or error:", error);
  }

  // Add dashboard metrics
  try {
    await db.insert(dashboardMetrics).values({
      contractNo: "20250708140",
      startDate: "2025-08-03",
      originalFinish: "2027-02-02",
      contractValue: "192504483",
      contractor: "SHADE Corporation Ltd",
      pmcm: "IDS_G3_Team (1)",
      pm: "Mr. Claudiu Birta",
      projectControlLead: "Hassan Mohamed",
    });
    console.log("✅ Dashboard metrics created");
  } catch (error) {
    console.log("⚠️  Dashboard metrics already exist or error:", error);
  }

  // Add sample daily metric
  try {
    await db.insert(dailyMetrics).values({
      dataDate: "2026-02-01",
      forecastedFinish: "2027-04-21",
      plannedProgress: "24.94",
      actualProgress: "30.00",
      executedWorksValue: "24244027",
      pqi: "96.70",
      hsepi: "97.50",
      safeManHours: "268880",
      averageManpower: "179",
    });
    console.log("✅ Sample daily metric created");
  } catch (error) {
    console.log("⚠️  Daily metric already exists or error:", error);
  }

  await connection.end();
  console.log("🎉 Seeding completed!");
}

seed().catch((error) => {
  console.error("❌ Seeding failed:", error);
  process.exit(1);
});
