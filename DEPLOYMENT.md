# Deployment Instructions for Hostinger

## Database Setup

The platform now uses **Hostinger MySQL** instead of PostgreSQL.

### Environment Variables Required in Hostinger:

```
DATABASE_URL=mysql://u211145084_hassan:Monmon@7488@127.0.0.1:3306/u211145084_hassan
NODE_ENV=production
PORT=3000
APP_URL=https://ksabr-ids.com
JWT_SECRET=ksabr-secret-key-2025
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

- **Username:** hassan
- **Password:** hassan123
- **Email:** eng.hassan2010@hotmail.com

### Notes:

- The migration file `0011_white_shooting_star.sql` contains all table definitions
- The seed script creates the admin user and initial data
- Make sure DATABASE_URL is correctly set in Hostinger environment variables
