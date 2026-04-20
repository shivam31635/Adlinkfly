# AdLinkFly Clone — MongoDB Edition

Full-featured URL shortener with monetization, built with Node.js, Express, MongoDB and EJS.
Same UI and features as AdLinkFly.

---

## ✅ Features

- **URL Shortening** — Create short links with optional custom aliases
- **Mass Shrinker** — Shorten up to 50 URLs at once
- **Quick Link API** — Shorten any URL via browser address bar
- **Interstitial Ads** — 5-second countdown ad page before redirect
- **Earnings System** — CPM-based earnings per view
- **Referral System** — Earn % from referred users' earnings
- **Withdrawal System** — Request payouts via PayPal, UPI, Bank, etc.
- **Statistics** — Daily charts, per-link stats, click logs
- **Admin Panel** — Manage users, links, withdrawals, site settings
- **Developers API** — REST API for external link shortening
- **Full Page Script** — JS snippet to auto-shorten all links on your site
- **MongoDB** — Full MongoDB support with Mongoose ODM

---

## ⚙️ Requirements

- Node.js v16+
- MongoDB (local or MongoDB Atlas)

---

## 🚀 Quick Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env`:
```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/adlinkfly
SESSION_SECRET=your-random-secret-here
SITE_URL=http://localhost:3000
CPM_RATE=0.40
MIN_WITHDRAWAL=5
REFERRAL_RATE=20
```

For MongoDB Atlas:
```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/adlinkfly
```

### 3. Seed the database (creates admin user)

```bash
node seed.js
```

Admin credentials:
- **Email:** admin@adlinkfly.com
- **Password:** admin123

### 4. Start the server

```bash
npm start
# or for development with auto-reload:
npm run dev
```

Open: **http://localhost:3000**

---

## 📁 Project Structure

```
adlinkfly/
├── app.js                  # Main Express app
├── seed.js                 # DB seeder (creates admin)
├── .env.example            # Environment config template
├── package.json
│
├── models/
│   ├── User.js             # User model (auth, earnings, referrals)
│   ├── Link.js             # Short link model
│   ├── Click.js            # Click/view tracking
│   ├── Withdrawal.js       # Withdrawal requests
│   └── Settings.js         # Site settings (singleton)
│
├── routes/
│   ├── auth.js             # Login, Register, Logout
│   ├── dashboard.js        # Dashboard + stats
│   ├── links.js            # Link CRUD + stats
│   ├── tools.js            # Quick Link, Mass Shrinker, etc.
│   ├── apiRoute.js         # Public REST API
│   ├── redirect.js         # Short URL redirect + click tracking
│   ├── withdraw.js         # Withdrawal requests
│   ├── referrals.js        # Referral system
│   ├── statistics.js       # Statistics page
│   ├── settings.js         # User profile/password
│   └── admin.js            # Admin panel
│
├── middleware/
│   ├── auth.js             # requireAuth, redirectIfAuth
│   └── helpers.js          # generateShortCode, isValidUrl
│
├── views/
│   ├── layouts/
│   │   ├── main.ejs        # Dashboard layout
│   │   ├── auth.ejs        # Login/register layout
│   │   └── admin.ejs       # Admin panel layout
│   ├── auth/               # Login & register pages
│   ├── links/              # Manage, create, stats pages
│   ├── tools/              # Quick link, mass, API, fullpage
│   ├── admin/              # Admin panel views
│   ├── settings/           # Profile & password pages
│   ├── dashboard.ejs
│   ├── withdraw.ejs
│   ├── referrals.ejs
│   ├── statistics.ejs
│   ├── redirect.ejs        # Interstitial ad page
│   ├── home.ejs            # Landing page
│   └── 404.ejs
│
└── public/
    ├── css/
    │   ├── style.css       # Main stylesheet
    │   └── admin.css       # Admin overrides
    └── js/
        └── main.js         # Sidebar, copy, UI interactions
```

---

## 🌐 API Usage

Shorten a link via the public API:

```
GET /api/v2?api=YOUR_TOKEN&url=https://example.com
GET /api/v2?api=YOUR_TOKEN&url=https://example.com&alias=mylink
GET /api/v2?api=YOUR_TOKEN&url=https://example.com&type=0   # no ads
GET /api/v2?api=YOUR_TOKEN&url=https://example.com&type=1   # with ads
```

Response:
```json
{
  "status": "success",
  "shortenedUrl": "http://localhost:3000/AbCd3F",
  "shortCode": "AbCd3F",
  "originalUrl": "https://example.com",
  "type": "interstitial"
}
```

---

## 🔑 Admin Access

After seeding, go to: **http://localhost:3000/admin**
Login with: admin@adlinkfly.com / admin123

> ⚠️ **Change the admin password immediately after first login!**

---

## 🚀 Production Deployment

1. Set `SITE_URL` to your domain
2. Use MongoDB Atlas for cloud DB
3. Use PM2: `pm2 start app.js --name adlinkfly`
4. Set up Nginx as reverse proxy
5. Enable HTTPS with Let's Encrypt

---

## 💡 Customization

- **CPM Rate** — Change in Admin → Settings or in `.env`
- **Ad Script** — Add your ad network code in Admin → Settings → Ad Script
- **Min Withdrawal** — Set in Admin → Settings

---

*Built as an AdLinkFly clone. For educational use.*
