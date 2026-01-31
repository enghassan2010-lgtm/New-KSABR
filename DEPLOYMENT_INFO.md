# KSABR Project Platform - Deployment Information

## 🌐 Live Website URL
**https://3000-ik0odtqaz1tt060vfmns2-97266ec7.sg1.manus.computer/**

---

## 🔐 Login Credentials

### Admin Account
- **Username:** `admin`
- **Password:** `admin123`
- **Email:** admin@ksabr.com
- **Role:** Administrator (full access)

---

## 📊 Database Information

### Local MySQL Database
- **Host:** localhost
- **Port:** 3306
- **Database:** ksabr_db
- **Username:** ksabr_user
- **Password:** ksabr_pass
- **Connection String:** `mysql://ksabr_user:ksabr_pass@localhost:3306/ksabr_db`

### Initial Data
- **Project Start Date:** August 3, 2025 ✅ (Fixed)
- **Original Finish Date:** December 31, 2026
- **Contract No:** KSABR-2025-001
- **Latest Data Date:** January 29, 2026

---

## ✅ Applied Fixes

### 1. Code Fix
- **File:** `client/src/pages/Home.tsx`
- **Issue:** Duplicate declaration of `originalFinish` variable
- **Status:** ✅ Fixed (line 405 removed)

### 2. OAuth Configuration
- **File:** `client/src/const.ts`
- **Issue:** Missing OAuth environment variables causing crash
- **Status:** ✅ Fixed (added fallback values)

### 3. Database Setup
- **Status:** ✅ Complete
  - MySQL server installed and running
  - Database created with all tables
  - Initial project data inserted
  - Admin user created

---

## 🚀 Features Available

### Dashboard
- ✅ Executive Dashboard with KPIs
- ✅ Project Timeline & Duration
- ✅ Time Analysis (Elapsed/Remaining)
- ✅ Financial Summary
- ✅ Cumulative Progress Tracking
- ✅ HSE Metrics
- ✅ Performance Indicators (SPI, CPI, Quality, HSE)

### Data Management
- ✅ Date Selection (view historical data)
- ✅ Update Dashboard Data (Admin only)
- ✅ Daily Metrics Tracking

### Other Features
- ✅ Reporting (placeholder)
- ✅ Meetings (placeholder)
- ✅ Issues (placeholder)
- ✅ Progress (placeholder)
- ✅ Project Trackers (placeholder)

---

## 📝 Project Structure

```
ksabr-latest/
├── client/              # Frontend (React + Vite)
│   ├── src/
│   │   ├── pages/      # Dashboard pages
│   │   ├── components/ # UI components
│   │   └── lib/        # Utilities
├── server/              # Backend (Express + tRPC)
│   ├── _core/          # Core server logic
│   └── db.ts           # Database queries
├── drizzle/             # Database schema & migrations
├── shared/              # Shared types & constants
└── .env                 # Environment variables
```

---

## ⚙️ Technology Stack

- **Frontend:** React 19, Vite, TailwindCSS, Radix UI
- **Backend:** Express, tRPC, Node.js
- **Database:** MySQL 8.0
- **ORM:** Drizzle ORM
- **Charts:** Recharts
- **Forms:** React Hook Form + Zod
- **Authentication:** Local (username/password with bcrypt)

---

## 🔄 How to Update Data

1. Login with admin credentials
2. Click "Update" button (top right)
3. Select Data Date
4. Update metrics:
   - Forecasted Finish Date
   - Planned Progress (%)
   - Actual Progress (%)
   - Executed Work Value
   - PQI (Quality Index)
   - HSEPI (HSE Index)
   - Safe Man Hours
   - Average Manpower
5. Click "Save"

---

## 📌 Important Notes

### Current Limitations
- ⚠️ **Temporary Hosting:** Website runs on Manus sandbox (temporary)
- ⚠️ **Local Database:** MySQL runs locally (not persistent after sandbox shutdown)
- ⚠️ **No SSL Certificate:** Using HTTP (not HTTPS for production)

### For Permanent Deployment
To make this a truly permanent website, you'll need:

1. **Database Hosting:**
   - Sign up for TiDB Serverless (free): https://tidbcloud.com/
   - Or use PlanetScale, Neon, or any MySQL hosting
   - Update DATABASE_URL in .env

2. **Website Hosting:**
   - Deploy to Vercel (free): https://vercel.com/
   - Or use Netlify, Railway, Render
   - Connect GitHub repository for auto-deployment

3. **Domain Name (Optional):**
   - Purchase custom domain
   - Point to hosting provider

---

## 🛠️ Maintenance

### Backup Database
```bash
mysqldump -u ksabr_user -pksabr_pass ksabr_db > backup.sql
```

### Restore Database
```bash
mysql -u ksabr_user -pksabr_pass ksabr_db < backup.sql
```

### View Logs
```bash
# Server logs
cd /home/ubuntu/ksabr-latest
tail -f server.log

# MySQL logs
sudo tail -f /var/log/mysql/error.log
```

---

## 📞 Support

For issues or questions:
1. Check browser console for errors (F12)
2. Check server logs
3. Verify database connection
4. Contact system administrator

---

**Deployment Date:** January 30, 2026  
**Version:** 1.0.0  
**Status:** ✅ Active & Running
