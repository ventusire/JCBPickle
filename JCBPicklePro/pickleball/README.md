# 🏓 PicklePro Court Booking System

A complete, production-ready pickleball court booking platform with a customer-facing website and an owner admin dashboard.

---

## Features

**For Customers**
- Browse and filter courts (indoor/outdoor)
- Real-time slot availability calendar
- Instant booking with confirmation
- View and cancel personal bookings
- Account registration and profile management

**For the Owner (Admin)**
- Dashboard with revenue and booking stats
- Manage all bookings (view, cancel)
- Add/deactivate/delete courts
- Manage users
- Configure site settings (hours, pricing, cancellation policy)

---

## Default Login

After first start, the system creates a default admin account:
- **Email:** admin@picklepro.com
- **Password:** admin123
- ⚠️ **Change this immediately after first login!**

---

## Project Structure

```
pickleball/
├── server.js          # Main Express server
├── package.json
├── .env.example       # Environment config template
├── db/
│   ├── index.js       # Database setup & seeding
│   └── data.json      # Auto-generated database file
├── routes/
│   ├── auth.js        # Login, register, logout
│   ├── courts.js      # Court management
│   ├── bookings.js    # Booking management
│   ├── settings.js    # Site settings
│   └── users.js       # User management
├── middleware/
│   └── auth.js        # JWT authentication
└── public/            # Frontend (served statically)
    ├── index.html
    ├── css/style.css
    └── js/
        ├── api.js       # API helper
        ├── components.js # UI components
        ├── pages.js     # Customer pages
        ├── admin.js     # Admin dashboard
        └── app.js       # Router
```

---

## 🚀 Deployment Guide

### Option 1: Deploy to Railway (Recommended — Free tier available)

Railway is the easiest platform for Node.js apps.

**Steps:**
1. Create a free account at https://railway.app
2. Install Railway CLI:
   ```bash
   npm install -g @railway/cli
   ```
3. In your project folder:
   ```bash
   railway login
   railway init
   railway up
   ```
4. Set environment variables in Railway dashboard:
   - `JWT_SECRET` = any long random string (use https://randomkeygen.com)
   - `NODE_ENV` = production
5. Railway gives you a free `.railway.app` URL instantly.

---

### Option 2: Deploy to Render (Free tier available)

1. Push your code to GitHub (private or public repo).
2. Go to https://render.com → New → Web Service.
3. Connect your GitHub repo.
4. Set these options:
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
5. Add environment variables:
   - `JWT_SECRET` = random secret
   - `NODE_ENV` = production
6. Click Deploy. Done!

---

### Option 3: Deploy to a VPS (DigitalOcean, Linode, etc.)

Best for full control and custom domain.

**Step 1 — Create a server**
- Create a Ubuntu 22.04 droplet ($6/mo minimum)
- SSH into your server

**Step 2 — Install Node.js**
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
```

**Step 3 — Upload your project**
```bash
# On your local machine:
scp -r ./pickleball root@YOUR_SERVER_IP:/var/www/pickleball

# Or use git:
git clone https://github.com/yourusername/pickleball /var/www/pickleball
```

**Step 4 — Install dependencies**
```bash
cd /var/www/pickleball
npm install --production
```

**Step 5 — Set environment variables**
```bash
cp .env.example .env
nano .env
# Edit JWT_SECRET to a random long string
```

**Step 6 — Install PM2 (process manager)**
```bash
sudo npm install -g pm2
pm2 start server.js --name pickleball
pm2 startup   # Auto-start on reboot
pm2 save
```

**Step 7 — Install Nginx (reverse proxy)**
```bash
sudo apt install nginx -y
sudo nano /etc/nginx/sites-available/pickleball
```

Paste this config:
```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/pickleball /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

**Step 8 — Set up SSL (HTTPS) with Let's Encrypt**
```bash
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

---

### Option 4: Deploy to Heroku

1. Install Heroku CLI: https://devcenter.heroku.com/articles/heroku-cli
2. Create a `Procfile` in project root:
   ```
   web: node server.js
   ```
3. Deploy:
   ```bash
   heroku login
   heroku create your-app-name
   heroku config:set JWT_SECRET=your-secret-here
   heroku config:set NODE_ENV=production
   git push heroku main
   ```

---

## 📌 Important Post-Deployment Checklist

- [ ] Change admin password (admin@picklepro.com → Admin Panel → Profile)
- [ ] Update site name in Admin → Settings
- [ ] Update contact info (address, phone, email) in Admin → Settings
- [ ] Set correct opening/closing hours
- [ ] Set correct pricing per court
- [ ] Set cancellation policy (hours)
- [ ] Change `JWT_SECRET` environment variable to something random and private
- [ ] Set up a custom domain (optional)
- [ ] Enable HTTPS/SSL (required for production)

---

## 💾 Database Backup

The database is stored in `db/data.json`. Back this up regularly:

```bash
# Manual backup
cp /var/www/pickleball/db/data.json ~/backup-$(date +%Y%m%d).json

# Automated daily backup (add to crontab)
0 2 * * * cp /var/www/pickleball/db/data.json ~/backups/data-$(date +\%Y\%m\%d).json
```

---

## 🛠 Local Development

```bash
# Install dependencies
npm install

# Start development server (auto-restart on changes)
npm run dev

# Or start normally
npm start
```

Open http://localhost:3000 in your browser.

---

## Customization Tips

**Change color scheme:** Edit CSS variables at the top of `public/css/style.css`  
**Change site name/logo:** Admin Panel → Settings → Site Name  
**Add more courts:** Admin Panel → Courts → Add Court  
**Adjust booking rules:** Admin Panel → Settings  

---

## Tech Stack

- **Backend:** Node.js + Express
- **Database:** JSON file (lowdb) — no external database needed
- **Auth:** JWT tokens (HTTP-only cookies)
- **Frontend:** Vanilla HTML/CSS/JS (no build step required)
- **Deployment:** Works on any Node.js host
