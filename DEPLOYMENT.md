# Deployment Instructions for Hostinger

## Database Setup

The platform now uses **Hostinger MySQL** instead of PostgreSQL.

### Environment Variables Required in Hostinger:

```
DATABASE_URL=mysql://u211145084_ksabr_user:Xaccah@7488@localhost:3306/u211145084_ksabr_project
NODE_ENV=production
PORT=3000
APP_URL=https://ksabr-ids.com
JWT_SECRET=your-jwt-secret-here
TELEGRAM_BOT_TOKEN=your-telegram-bot-token
TELEGRAM_CHAT_ID=your-telegram-chat-id
```

### Steps to Deploy:

1. **Push code to GitHub** (already done automatically)

2. **Hostinger will auto-deploy** the code

3. **Run migrations via SSH** (one-time setup):
   ```bash
   cd ~/domains/ksabr-ids.com/public_html
   pnpm drizzle-kit push
   ```

4. **Seed the database** (one-time setup):
   ```bash
   pnpm db:seed
   ```

5. **Restart the application** from Hostinger hPanel

### Login Credentials:

- **Username:** admin
- **Password:** Xaccah@123
- **Email:** eng.hassan2010@hotmail.com

### Notes:

- The migration file `0011_white_shooting_star.sql` contains all table definitions
- The seed script creates the admin user and initial data
- Make sure DATABASE_URL is correctly set in Hostinger environment variables
