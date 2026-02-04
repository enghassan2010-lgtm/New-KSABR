# KSABR Project Platform - Complete Deployment Guide

This guide provides comprehensive instructions for deploying the KSABR Project Platform to a production environment with a permanent domain.

## 📋 Prerequisites

- Domain name (e.g., ksabr.yourdomain.com)
- VPS or Cloud Server (recommended: 2GB RAM, 2 CPU cores minimum)
- MySQL database (local or managed service)
- SSL certificate (Let's Encrypt recommended)

## 🎯 Deployment Options

### Option 1: VPS Deployment (Full Control)

Deploy both frontend and backend on your own VPS with complete control.

**Pros:**
- Full control over server
- No hosting limitations
- Better for customization

**Cons:**
- Requires server management
- More setup time

### Option 2: Hostinger Deployment (Existing Setup)

Use existing Hostinger configuration.

**Pros:**
- Already configured
- Managed hosting
- Auto-deployment from GitHub

**Cons:**
- Less control
- Hosting limitations

## 🚀 Option 1: VPS Deployment (Recommended)

### 1. Server Setup

#### 1.1 Create VPS Instance

Recommended providers:
- DigitalOcean (Droplet) - $12/month
- Linode - $12/month
- AWS EC2 - Variable pricing
- Vultr - $12/month

Minimum specs:
- **OS**: Ubuntu 22.04 LTS
- **RAM**: 2GB
- **CPU**: 2 cores
- **Storage**: 50GB SSD

#### 1.2 Initial Server Configuration

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 18+
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install pnpm
npm install -g pnpm

# Install MySQL
sudo apt install -y mysql-server

# Secure MySQL
sudo mysql_secure_installation

# Install Nginx
sudo apt install -y nginx

# Install PM2 (process manager)
sudo npm install -g pm2

# Install Git
sudo apt install -y git
```

### 2. Database Setup

#### 2.1 Create Database

```bash
sudo mysql -u root -p
```

```sql
CREATE DATABASE ksabr_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'ksabr_user'@'localhost' IDENTIFIED BY 'STRONG_PASSWORD_HERE';
GRANT ALL PRIVILEGES ON ksabr_db.* TO 'ksabr_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

#### 2.2 Import Existing Data

```bash
# Export from current database
mysqldump -u ksabr_user -pksabr_pass ksabr_db > ksabr_backup.sql

# Transfer to production server (use scp or similar)
scp ksabr_backup.sql user@your-server-ip:/tmp/

# Import on production
mysql -u ksabr_user -p ksabr_db < /tmp/ksabr_backup.sql
```

### 3. Application Deployment

#### 3.1 Clone Repository

```bash
cd /var/www
sudo git clone https://github.com/YOUR_USERNAME/ksabr-live.git
cd ksabr-live
sudo chown -R $USER:$USER /var/www/ksabr-live
```

#### 3.2 Install Dependencies

```bash
pnpm install
```

#### 3.3 Configure Environment

```bash
nano .env
```

Add production configuration:

```env
# Database
DATABASE_URL=mysql://ksabr_user:STRONG_PASSWORD_HERE@localhost:3306/ksabr_db

# Server
PORT=3000
NODE_ENV=production

# OAuth (optional)
OAUTH_SERVER_URL=
OAUTH_CLIENT_ID=
OAUTH_CLIENT_SECRET=

# Analytics (optional)
VITE_ANALYTICS_ENDPOINT=
VITE_ANALYTICS_WEBSITE_ID=
```

#### 3.4 Run Database Migrations

```bash
pnpm drizzle-kit push
```

#### 3.5 Build Application

```bash
pnpm build
```

#### 3.6 Start with PM2

```bash
pm2 start npm --name "ksabr-platform" -- start
pm2 save
pm2 startup
```

### 4. Nginx Configuration

#### 4.1 Create Nginx Config

```bash
sudo nano /etc/nginx/sites-available/ksabr-live
```

Add configuration:

```nginx
server {
    listen 80;
    server_name your-domain.com www.your-domain.com;

    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com www.your-domain.com;

    # SSL Configuration (will be added by Certbot)
    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;
    
    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    
    # Proxy to Node.js application
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # Static files caching
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        proxy_pass http://localhost:3000;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

#### 4.2 Enable Site

```bash
sudo ln -s /etc/nginx/sites-available/ksabr-live /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 5. SSL Certificate Setup

#### 5.1 Install Certbot

```bash
sudo apt install -y certbot python3-certbot-nginx
```

#### 5.2 Obtain Certificate

```bash
sudo certbot --nginx -d your-domain.com -d www.your-domain.com
```

### 6. Domain Configuration

Add these DNS records at your domain registrar:

| Type | Name | Value | TTL |
|------|------|-------|-----|
| A | @ | YOUR_SERVER_IP | 3600 |
| A | www | YOUR_SERVER_IP | 3600 |

## 🚀 Option 2: Hostinger Deployment (Existing)

### Current Hostinger Setup

**Domain**: ksabr-ids.com  
**Database**: MySQL (u211145084_hassan)  
**Auto-deployment**: Enabled from GitHub

### Environment Variables (Already Set)

```env
DATABASE_URL=mysql://u211145084_hassan:Monmon@7488@127.0.0.1:3306/u211145084_hassan
NODE_ENV=production
PORT=3000
APP_URL=https://ksabr-ids.com
JWT_SECRET=ksabr-secret-key-2025
```

### To Update Hostinger Deployment

1. **Push to GitHub** (automatic deployment will trigger)
2. **Wait for auto-deployment** (5-10 minutes)
3. **Verify deployment** at https://ksabr-ids.com

### Manual Deployment (if needed)

```bash
# SSH to Hostinger
ssh u211145084@your-hostinger-server

# Navigate to project
cd ~/domains/ksabr-ids.com/public_html

# Pull latest changes
git pull origin main

# Install dependencies
pnpm install

# Run migrations
pnpm drizzle-kit push

# Build
pnpm build

# Restart from hPanel
```

## 📊 Post-Deployment Checklist

### Verify Installation

- [ ] Website accessible at domain
- [ ] SSL certificate working (HTTPS)
- [ ] Login functionality working
- [ ] Dashboard loads correctly
- [ ] Database connection working
- [ ] All CRUD operations functional

### Security Checks

- [ ] Strong database password set
- [ ] `.env` file not publicly accessible
- [ ] Firewall configured
- [ ] SSL/TLS enabled
- [ ] Security headers configured

### Performance Checks

- [ ] Page load time < 3 seconds
- [ ] Database queries optimized
- [ ] Static assets cached
- [ ] Gzip compression enabled

## 🔧 Maintenance

### Regular Backups

```bash
# Create backup script
nano /var/www/ksabr-live/backup.sh
```

```bash
#!/bin/bash
BACKUP_DIR="/var/backups/ksabr"
DATE=$(date +%Y%m%d_%H%M%S)
mkdir -p $BACKUP_DIR

mysqldump -u ksabr_user -pPASSWORD ksabr_db | gzip > $BACKUP_DIR/ksabr_db_$DATE.sql.gz

# Keep only last 7 days
find $BACKUP_DIR -name "*.sql.gz" -mtime +7 -delete
```

```bash
chmod +x /var/www/ksabr-live/backup.sh

# Schedule daily backup at 2 AM
crontab -e
```

Add:
```
0 2 * * * /var/www/ksabr-live/backup.sh >> /var/log/ksabr-backup.log 2>&1
```

### Monitoring

```bash
# View application logs
pm2 logs ksabr-platform

# Monitor resources
pm2 monit

# Check status
pm2 status
```

### Updates

```bash
cd /var/www/ksabr-live
git pull origin main
pnpm install
pnpm build
pm2 restart ksabr-platform
```

## 🆘 Troubleshooting

### Application Won't Start

```bash
pm2 logs ksabr-platform
sudo lsof -i :3000
pm2 restart ksabr-platform
```

### Database Connection Issues

```bash
sudo systemctl status mysql
mysql -u ksabr_user -p ksabr_db
cat /var/www/ksabr-live/.env
```

### SSL Certificate Issues

```bash
sudo certbot renew
sudo certbot certificates
```

## 📞 Support

For deployment support, contact: eng.hassan2010@hotmail.com

---

**Last Updated**: February 4, 2026  
**Version**: 1.0.0
