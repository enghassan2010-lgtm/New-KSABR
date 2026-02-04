# KSABR Platform - Quick Start Guide

## 🚀 Getting Started in 5 Minutes

### Prerequisites
- Node.js 18+
- pnpm
- MySQL 8+

### 1. Clone Repository

```bash
git clone https://github.com/engineerhassan2010-png/KSABR-Platform.git
cd KSABR-Platform
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Setup Database

```bash
# Create database
mysql -u root -p
```

```sql
CREATE DATABASE ksabr_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'ksabr_user'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON ksabr_db.* TO 'ksabr_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

### 4. Configure Environment

Create `.env` file:

```env
DATABASE_URL=mysql://ksabr_user:your_password@localhost:3306/ksabr_db
PORT=3000
NODE_ENV=development
```

### 5. Run Migrations

```bash
pnpm drizzle-kit push
```

### 6. Start Development Server

```bash
pnpm dev
```

Visit: http://localhost:3000

## 📚 Next Steps

- Read [README.md](./README.md) for full documentation
- Read [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) for production deployment
- Check [database_schema.sql](./database_schema.sql) for database structure

## 🔐 Default Login

- **Username**: hassan
- **Email**: eng.hassan2010@hotmail.com
- **Password**: (set during first run or seed)

## 🆘 Need Help?

Contact: eng.hassan2010@hotmail.com

---

**Repository**: https://github.com/engineerhassan2010-png/KSABR-Platform  
**Last Updated**: February 4, 2026
