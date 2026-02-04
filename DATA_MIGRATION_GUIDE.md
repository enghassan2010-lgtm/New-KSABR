# KSABR Platform - Data Migration Guide

## 📊 Database Backup Information

**Backup File**: `ksabr_full_backup_with_data.sql`  
**Created**: February 4, 2026  
**Size**: 35 KB  
**Location**: Root directory of repository

### 📈 Data Summary

| Table | Records | Description |
|-------|---------|-------------|
| **daily_metrics** | 187 | Daily project metrics from Jan 1 - Feb 5, 2026 |
| **users** | 1 | Admin user (hassan) |
| **dashboard_metrics** | 1 | Project static information |

---

## 🚀 How to Import Data on New Server

### Step 1: Clone Repository

```bash
git clone https://github.com/engineerhassan2010-png/KSABR-Platform.git
cd KSABR-Platform
```

### Step 2: Install Dependencies

```bash
pnpm install
```

### Step 3: Create Database

```bash
mysql -u root -p
```

```sql
CREATE DATABASE ksabr_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'ksabr_user'@'localhost' IDENTIFIED BY 'your_secure_password';
GRANT ALL PRIVILEGES ON ksabr_db.* TO 'ksabr_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

### Step 4: Import Full Backup (Schema + Data)

```bash
mysql -u ksabr_user -p ksabr_db < ksabr_full_backup_with_data.sql
```

This will create:
- ✅ All tables with correct schema
- ✅ All 187 daily_metrics records
- ✅ Admin user (hassan)
- ✅ Dashboard static information

### Step 5: Configure Environment

Create `.env` file:

```env
DATABASE_URL=mysql://ksabr_user:your_secure_password@localhost:3306/ksabr_db
PORT=3000
NODE_ENV=production
```

### Step 6: Build and Start

```bash
# Build
pnpm build

# Start with PM2
pm2 start npm --name ksabr -- start
pm2 save
```

---

## ✅ Verify Data Import

### Check Record Count

```bash
mysql -u ksabr_user -p ksabr_db
```

```sql
-- Should return 187
SELECT COUNT(*) FROM daily_metrics;

-- Should return 1
SELECT COUNT(*) FROM users;

-- Should return 1
SELECT COUNT(*) FROM dashboard_metrics;
```

### Check Date Range

```sql
-- Should show: 2026-01-01 to 2026-02-05
SELECT MIN(data_date), MAX(data_date) FROM daily_metrics;
```

### Test Login

- **Username**: hassan
- **Email**: eng.hassan2010@hotmail.com
- **Password**: hassan123 (default - change in production!)

---

## 🔄 Alternative: Import Only Schema (Start Fresh)

If you want to start with empty database:

### Option A: Use Drizzle Migrations

```bash
# This creates tables without data
pnpm drizzle-kit push
```

### Option B: Use Schema File

```bash
mysql -u ksabr_user -p ksabr_db < database_schema.sql
```

Then add data manually through Update Dashboard interface.

---

## 📊 Data Details

### daily_metrics Records

**Date Range**: January 1, 2026 - February 5, 2026  
**Total Days**: 187 records  
**Fields**:
- data_date (unique)
- forecasted_finish
- planned_progress
- actual_progress
- executed_works_value
- pqi (Project Quality Index)
- hsepi (HSE Performance Index)
- safe_man_hours
- average_manpower

### users Table

**Admin User**:
- Username: hassan
- Email: eng.hassan2010@hotmail.com
- Role: admin
- Status: approved

### dashboard_metrics Table

**Project Information**:
- Contract Number: 20250708140
- Project Start: 2025-08-03
- Original End: 2027-02-02
- Contract Value: 192,504,483
- Contractor: SHADE Corporation Ltd
- PMCM: IDS_G3_Team (1)
- Project Manager: Mr. Claudiu Birta
- Project Controls Lead: Hassan Mohamed

---

## 🔒 Security Notes

### Change Default Password

After import, change the admin password:

```sql
-- Login to MySQL
mysql -u ksabr_user -p ksabr_db

-- Update password (use bcrypt hash)
UPDATE users SET password_hash = 'new_bcrypt_hash' WHERE username = 'hassan';
```

Or change through the application interface.

### Update Database Credentials

In production, use strong passwords:

```env
DATABASE_URL=mysql://ksabr_user:STRONG_RANDOM_PASSWORD@localhost:3306/ksabr_db
```

---

## 🆘 Troubleshooting

### Error: Access denied

```bash
# Grant privileges again
mysql -u root -p
```

```sql
GRANT ALL PRIVILEGES ON ksabr_db.* TO 'ksabr_user'@'localhost';
FLUSH PRIVILEGES;
```

### Error: Table already exists

```bash
# Drop database and recreate
mysql -u root -p
```

```sql
DROP DATABASE ksabr_db;
CREATE DATABASE ksabr_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Then import again.

### Error: Unknown database

Make sure database is created before import:

```sql
CREATE DATABASE ksabr_db;
```

---

## 📞 Support

For data migration issues, contact: eng.hassan2010@hotmail.com

---

**Last Updated**: February 4, 2026  
**Backup File**: ksabr_full_backup_with_data.sql  
**Records**: 187 daily_metrics + 1 user + 1 dashboard_metrics
