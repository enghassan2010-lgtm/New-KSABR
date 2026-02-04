# KSABR Project Platform

A comprehensive construction project monitoring platform for tracking project execution, generating reports, and managing meetings.

## 🚀 Features

### Executive Dashboard
- Real-time project metrics visualization
- Progress tracking with planned vs actual comparison
- Key Performance Indicators (KPI) display
- Interactive charts and graphs

### Update Dashboard
- Daily metrics data entry and management
- CRUD operations (Create, Read, Update, Delete)
- Date-based record management
- Real-time data validation

### Reporting
- Daily progress reports
- Customizable report generation
- Export capabilities

### Meetings Management
- Weekly HSE meetings tracking
- Meeting scheduling and notes
- Action items management

### Progress Tracking
- Progress metrics visualization
- Historical data analysis
- Trend analysis

## 🛠️ Tech Stack

### Frontend
- **React** 18.3.1 with TypeScript
- **Vite** for fast development and building
- **TailwindCSS** for styling
- **Recharts** for data visualization
- **React Router** for navigation
- **Sonner** for toast notifications
- **NProgress** for loading indicators

### Backend
- **Node.js** with Express
- **tRPC** for type-safe API
- **Drizzle ORM** for database operations
- **MySQL** database
- **Zod** for validation

### Development Tools
- **pnpm** for package management
- **TypeScript** for type safety
- **ESLint** for code quality
- **tsx** for TypeScript execution

## 📋 Prerequisites

- Node.js 18+ 
- pnpm 8+
- MySQL 8+

## 🔧 Installation

### 1. Clone the repository

```bash
git clone <repository-url>
cd ksabr-live
```

### 2. Install dependencies

```bash
pnpm install
```

### 3. Database Setup

#### Create MySQL database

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

#### Run migrations

```bash
pnpm drizzle-kit push
```

### 4. Environment Configuration

Create `.env` file in the root directory:

```env
# Database
DATABASE_URL=mysql://ksabr_user:your_secure_password@localhost:3306/ksabr_db

# Server
PORT=3000
NODE_ENV=development

# OAuth (optional)
OAUTH_SERVER_URL=
OAUTH_CLIENT_ID=
OAUTH_CLIENT_SECRET=

# Analytics (optional)
VITE_ANALYTICS_ENDPOINT=
VITE_ANALYTICS_WEBSITE_ID=
```

### 5. Start Development Server

```bash
pnpm dev
```

The application will be available at `http://localhost:3000`

## 📦 Project Structure

```
ksabr-live/
├── client/                 # Frontend React application
│   ├── src/
│   │   ├── components/    # Reusable React components
│   │   ├── pages/        # Page components
│   │   ├── lib/          # Utility functions
│   │   └── index.tsx     # Entry point
│   └── index.html
├── server/                # Backend Node.js application
│   ├── routers.ts        # tRPC routers
│   ├── db.ts            # Database operations
│   └── index.ts         # Server entry point
├── drizzle/              # Database schema and migrations
│   ├── schema.ts        # Database schema definitions
│   └── *.sql            # Migration files
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## 🗄️ Database Schema

### daily_metrics
Main table for storing daily project metrics:

| Column | Type | Description |
|--------|------|-------------|
| id | INT | Primary key |
| data_date | DATE | Unique date for metrics |
| forecasted_finish | DATE | Project forecasted completion date |
| planned_progress | DECIMAL(5,4) | Planned progress percentage |
| actual_progress | DECIMAL(5,4) | Actual progress percentage |
| executed_works_value | BIGINT | Value of executed works |
| pqi | DECIMAL(5,2) | Project Quality Index |
| hsepi | DECIMAL(5,2) | Health, Safety & Environment Performance Index |
| safe_man_hours | BIGINT | Safe man hours worked |
| average_manpower | INT | Average manpower count |
| created_at | TIMESTAMP | Record creation time |
| updated_at | TIMESTAMP | Last update time |

### users
User authentication and management:

| Column | Type | Description |
|--------|------|-------------|
| id | INT | Primary key |
| username | VARCHAR(50) | Unique username |
| email | VARCHAR(100) | User email |
| password_hash | VARCHAR(255) | Hashed password |
| role | ENUM | User role (admin/user) |
| created_at | TIMESTAMP | Account creation time |

## 🔒 Security Features

- Password hashing with bcrypt
- Environment variable protection
- SQL injection prevention via Drizzle ORM
- CORS configuration
- Input validation with Zod

## 🚀 Deployment

### Production Build

```bash
pnpm build
```

### Start Production Server

```bash
pnpm start
```

### Environment Variables for Production

Update `.env` with production values:

```env
NODE_ENV=production
DATABASE_URL=mysql://user:pass@production-host:3306/ksabr_db
PORT=3000
```

### Recommended Hosting

- **Frontend**: Vercel, Netlify, or any static hosting
- **Backend**: VPS (DigitalOcean, Linode, AWS EC2)
- **Database**: Managed MySQL (AWS RDS, DigitalOcean Managed Database)

### Deployment Steps

1. **Database Setup**
   - Create production MySQL database
   - Run migrations: `pnpm drizzle-kit push`
   - Import initial data if needed

2. **Backend Deployment**
   - Deploy to VPS or cloud platform
   - Configure environment variables
   - Set up process manager (PM2)
   - Configure reverse proxy (Nginx)

3. **Frontend Deployment**
   - Build production bundle: `pnpm build`
   - Deploy `dist/` folder to hosting
   - Configure custom domain
   - Set up SSL certificate

## 📝 API Documentation

### tRPC Endpoints

#### Dashboard Router

- `dashboard.getLatestMetrics` - Get latest daily metrics
- `dashboard.updateDaily` - Update/insert daily metrics
- `dashboard.deleteDaily` - Delete daily metrics by ID
- `dashboard.getAllMetrics` - Get all daily metrics

#### Auth Router (if implemented)

- `auth.login` - User login
- `auth.register` - User registration
- `auth.logout` - User logout

## 🧪 Testing

```bash
# Run tests (when implemented)
pnpm test

# Run tests in watch mode
pnpm test:watch

# Generate coverage report
pnpm test:coverage
```

## 🐛 Known Issues & Fixes

All critical issues have been resolved:

- ✅ UNIQUE constraint violation on dataDate
- ✅ MySQL `.returning()` compatibility
- ✅ Timezone handling for dates
- ✅ Delete functionality
- ✅ Forecasted finish date updates

See `ALL_FIXES_COMPLETE.md` for detailed fix history.

## 📚 Additional Documentation

- [Database Schema](./drizzle/schema.ts)
- [API Routes](./server/routers.ts)
- [Frontend Components](./client/src/components/)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is proprietary and confidential.

## 👥 Team

- **Project Manager**: Hassan
- **Email**: eng.hassan2010@hotmail.com

## 🆘 Support

For support and questions, contact: eng.hassan2010@hotmail.com

---

**Last Updated**: February 4, 2026
**Version**: 1.0.0
**Status**: Production Ready ✅
