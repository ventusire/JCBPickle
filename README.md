# 🏓 JCBPicklePro — Pickleball Court Booking System

![Node.js](https://img.shields.io/badge/Node.js-20.x-339933?style=flat-square&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.x-000000?style=flat-square&logo=express&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)
![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen?style=flat-square)

A complete, full-stack pickleball court booking platform. Customers can browse courts, check real-time availability, and book slots instantly. The court owner gets a full admin dashboard to manage bookings, courts, users, and site settings — no technical knowledge required after deployment.

> **Zero build step. No external database. Deploy in minutes.**

---

## ✨ Features

### For Customers
- 🏓 Browse indoor and outdoor courts with filtering
- 📅 Interactive availability calendar with real-time slot checking
- ⚡ Instant booking confirmation
- 📋 Personal bookings dashboard with cancellation
- 👤 Account registration, login, and profile management

### For the Owner (Admin Dashboard)
- 📊 Revenue and booking statistics overview
- 📅 View and manage all bookings across all courts
- 🏓 Add, activate, deactivate, and delete courts
- 👥 View and manage registered users
- ⚙️ Configure everything — hours, pricing, cancellation policy, contact info

---

## 🖥️ Screenshots

> Add your screenshots here after deployment.
> Suggested shots: Home page · Courts page · Booking flow · Admin dashboard

---

## 🚀 Quick Start (Local)

```bash
# 1. Clone the repo
git clone https://github.com/yourusername/pickleball-booking.git
cd pickleball-booking

# 2. Install dependencies
npm install

# 3. Start the server
npm start

# 4. Open in your browser
# http://localhost:3000
```

**Default admin login:**
| Field | Value |
|-------|-------|
| Email | admin@picklepro.com |
| Password | admin123 |

> ⚠️ Change these credentials immediately after your first login.

---

## 📁 Project Structure

```
pickleball-booking/
├── server.js               # Express app entry point
├── package.json
├── .env.example            # Environment variable template
├── db/
│   ├── index.js            # Database init & seed data
│   └── data.json           # Auto-generated JSON database
├── routes/
│   ├── auth.js             # Login, register, logout
│   ├── courts.js           # Court CRUD + availability
│   ├── bookings.js         # Booking management & stats
│   ├── settings.js         # Site configuration
│   └── users.js            # User management
├── middleware/
│   └── auth.js             # JWT authentication middleware
└── public/                 # Static frontend (no build needed)
    ├── index.html
    ├── css/
    │   └── style.css
    └── js/
        ├── api.js           # Fetch wrapper for all API calls
        ├── components.js    # Navbar, footer, modals, calendar
        ├── pages.js         # Home, courts, booking, profile pages
        ├── admin.js         # Admin dashboard tabs
        └── app.js           # Client-side router
```

---

## 🌐 Deployment

### Option 1 — Railway ✅ Recommended (Free tier)

1. Push this repo to GitHub
2. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub**
3. Select your repo
4. Add environment variables:
   ```
   JWT_SECRET=your-long-random-secret
   NODE_ENV=production
   ```
5. Done — Railway gives you a live `.railway.app` URL

---

### Option 2 — Render (Free tier)

1. Go to [render.com](https://render.com) → **New** → **Web Service**
2. Connect your GitHub repo
3. Configure:
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
4. Add environment variables (`JWT_SECRET`, `NODE_ENV=production`)
5. Click **Deploy**

---

### Option 3 — VPS (DigitalOcean, Linode, etc.)

Best option for a custom domain and full control (~$6/mo).

**1. Install Node.js on your server**
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
```

**2. Upload and install**
```bash
git clone https://github.com/yourusername/pickleball-booking.git /var/www/pickleball
cd /var/www/pickleball
npm install --production
cp .env.example .env
nano .env   # Set JWT_SECRET to a long random string
```

**3. Run with PM2 (keeps it alive after reboot)**
```bash
sudo npm install -g pm2
pm2 start server.js --name pickleball
pm2 startup && pm2 save
```

**4. Nginx reverse proxy config**
```bash
sudo apt install nginx -y
sudo nano /etc/nginx/sites-available/pickleball
```

Paste:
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
sudo nginx -t && sudo systemctl restart nginx
```

**5. Free SSL with Let's Encrypt**
```bash
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

---

### Option 4 — Heroku

```bash
# Create a Procfile
echo "web: node server.js" > Procfile

# Deploy
heroku login
heroku create your-app-name
heroku config:set JWT_SECRET=your-secret NODE_ENV=production
git push heroku main
```

---

## ⚙️ Environment Variables

Copy `.env.example` to `.env` and fill in your values:

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Port the server listens on | `3000` |
| `NODE_ENV` | Environment (`development` / `production`) | `development` |
| `JWT_SECRET` | Secret key for signing auth tokens — **change this!** | Insecure default |

---

## 📌 Post-Deployment Checklist

- [ ] Change the admin password via Admin Panel → Profile
- [ ] Update site name in Admin → Settings
- [ ] Set your address, phone, and contact email
- [ ] Configure opening and closing hours
- [ ] Set correct per-court pricing
- [ ] Set cancellation window (hours before booking)
- [ ] Set `JWT_SECRET` to a private random string in your environment
- [ ] Point a custom domain (optional)
- [ ] Enable HTTPS/SSL

---

## 💾 Database & Backups

All data is stored in `db/data.json` — no external database required.

```bash
# Manual backup
cp /var/www/pickleball/db/data.json ~/backup-$(date +%Y%m%d).json

# Automated daily backup via cron
0 2 * * * cp /var/www/pickleball/db/data.json ~/backups/data-$(date +\%Y\%m\%d).json
```

> For high-traffic deployments, consider migrating to SQLite or PostgreSQL.

---

## 🎨 Customization

| What | How |
|------|-----|
| Colors / theme | Edit CSS variables at the top of `public/css/style.css` |
| Site name & logo text | Admin Panel → Settings |
| Courts | Admin Panel → Courts → Add Court |
| Booking rules | Admin Panel → Settings |
| Opening hours | Admin Panel → Settings |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js 20.x |
| Framework | Express 4.x |
| Database | JSON flat file via [lowdb](https://github.com/typicode/lowdb) |
| Auth | JWT (HTTP-only cookies) + bcrypt |
| Frontend | Vanilla HTML / CSS / JavaScript |
| Fonts | Google Fonts (Syne + DM Sans) |

---

## 📄 License

MIT — free to use, modify, and sell.

---

## 🙌 Contributing

Pull requests are welcome! For major changes, please open an issue first.

1. Fork the repo
2. Create your branch: `git checkout -b feature/my-feature`
3. Commit your changes: `git commit -m 'Add my feature'`
4. Push: `git push origin feature/my-feature`
5. Open a Pull Request
