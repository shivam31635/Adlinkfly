# AdLinkFly — Firebase Edition 🔥

Full-featured monetized URL shortener built with **Node.js + Express + Firebase Realtime Database**.  
All AdLinkFly features intact — URL shortening, ads, earnings, referrals, withdrawals, admin panel, and REST API.

---

## ✅ Features

| Feature | Description |
|---|---|
| 🔗 URL Shortening | Create short links with optional custom aliases |
| 📦 Mass Shrinker | Shorten up to 50 URLs at once |
| ⚡ Quick Link | Shorten via browser address bar |
| 📺 Interstitial Ads | 5-second countdown ad page before redirect |
| 💰 Earnings System | CPM-based earnings per view |
| 👥 Referral System | Earn % from referred users' earnings |
| 💸 Withdrawal System | PayPal, UPI, Bank, Crypto, Paytm, Payoneer |
| 📊 Statistics | Daily charts, per-link stats, click logs |
| 🛠️ Admin Panel | Manage users, links, withdrawals, site settings |
| 🔌 Developers API | REST API for external link shortening |
| 📄 Full Page Script | JS snippet to auto-shorten all links on your site |
| 🔥 Firebase RTDB | 100% Firebase Realtime Database — no MongoDB needed |
| 🌐 Vercel Ready | Deploy serverless on Vercel in minutes |

---

## ⚙️ Requirements

- Node.js v18+
- A Firebase project with **Realtime Database enabled**
- (Optional) Vercel account for free serverless hosting

---

## 🚀 Quick Setup

### Step 1 — Clone & Install

```bash
npm install
```

### Step 2 — Create Firebase Project

1. Go to [https://console.firebase.google.com](https://console.firebase.google.com)
2. Click **Add Project** → give it a name → Continue
3. (Optional) Disable Google Analytics → **Create Project**

### Step 3 — Enable Realtime Database

1. In Firebase Console → left sidebar → **Build → Realtime Database**
2. Click **Create Database**
3. Choose region (e.g. `us-central1`)
4. Start in **locked mode** (we'll set rules next)
5. Copy the Database URL: `https://YOUR_PROJECT_ID-default-rtdb.firebaseio.com`

### Step 4 — Get Service Account Key

1. Firebase Console → ⚙️ Project Settings → **Service accounts** tab
2. Click **Generate new private key** → Download the JSON file
3. **Rename it to `firebase-service-account.json`** and place it in the project root

> ⚠️ This file is in `.gitignore` — never commit it to git!

### Step 5 — Configure Environment

```bash
cp .env.example .env
```

Edit `.env`:

```env
PORT=3000
SESSION_SECRET=some-long-random-string-here

# Path: just put firebase-service-account.json in root (auto-detected)
# OR paste JSON as env var (see below for Vercel)

FIREBASE_DATABASE_URL=https://YOUR_PROJECT_ID-default-rtdb.firebaseio.com

SITE_URL=http://localhost:3000
SITE_NAME=AdLinkFly
CPM_RATE=0.40
MIN_WITHDRAWAL=5
REFERRAL_RATE=20
```

### Step 6 — Set Firebase Database Rules

In Firebase Console → Realtime Database → **Rules** tab, paste:

```json
{
  "rules": {
    ".read": false,
    ".write": false,

    "users": {
      ".read": false,
      ".write": false,
      "$uid": {
        ".read": false,
        ".write": false
      }
    },

    "links": {
      ".read": false,
      ".write": false,
      "$linkId": {
        ".read": false,
        ".write": false
      }
    },

    "clicks": {
      ".read": false,
      ".write": false,
      "$clickId": {
        ".read": false,
        ".write": false
      }
    },

    "withdrawals": {
      ".read": false,
      ".write": false,
      "$wId": {
        ".read": false,
        ".write": false
      }
    },

    "settings": {
      ".read": false,
      ".write": false
    },

    "sessions": {
      ".read": false,
      ".write": false
    },

    "idx": {
      ".read": false,
      ".write": false
    }
  }
}
```

Click **Publish**.

> **Why all false?** Our app uses the **Admin SDK** (service account) which bypasses these rules entirely — it has full access regardless. These rules block all **client-side** access, keeping your data safe from browser-based attacks.

### Step 7 — Seed Database (creates admin user)

```bash
node seed.js
```

Output:
```
✅ Admin user created:
   Email:    admin@adlinkfly.com
   Password: admin123
✅ Default settings initialized
🚀 Seed complete! Run: npm start
```

> ⚠️ **Change admin password immediately after first login!**

### Step 8 — Start Server

```bash
npm start
# or with auto-reload:
npm run dev
```

Open: **http://localhost:3000**  
Admin: **http://localhost:3000/admin**

---

## 🌐 Firebase Database Structure

```
firebase-rtdb/
│
├── users/
│   └── {userId}/
│       ├── _id, username, email, password (hashed)
│       ├── apiToken, referralCode, referredBy
│       ├── balance, totalEarnings, referralEarnings
│       ├── isAdmin, isActive
│       ├── withdrawalMethod, withdrawalAccount
│       └── createdAt, updatedAt
│
├── links/
│   └── {linkId}/
│       ├── _id, user (userId), originalUrl, shortCode
│       ├── title, totalViews, earnings
│       ├── isActive, createdAt, updatedAt
│
├── clicks/
│   └── {clickId}/
│       ├── _id, link (linkId), user (userId)
│       ├── ip, country, earnings, createdAt
│
├── withdrawals/
│   └── {wId}/
│       ├── _id, user (userId), amount, method
│       ├── accountDetails, status, note
│       └── createdAt, updatedAt
│
├── settings/
│   ├── siteName, siteUrl, cpmRate
│   ├── minWithdrawal, referralRate
│   ├── adScript, announcement
│   └── maintenanceMode, updatedAt
│
├── sessions/            ← Express sessions (auto-managed)
│
└── idx/                 ← Fast-lookup indexes
    ├── emailToUser/     {emailKey} → userId
    ├── usernameToUser/  {username} → userId
    ├── apiTokenToUser/  {token} → userId
    ├── refCodeToUser/   {code} → userId
    ├── shortCodeToLink/ {code} → linkId
    ├── userLinks/       {userId}/{linkId} → true
    ├── linkClicks/      {linkId}/{clickId} → true
    ├── userClicks/      {userId}/{clickId} → true
    ├── userWithdrawals/ {userId}/{wId} → true
    ├── statusWithdrawals/{status}/{wId} → true
    └── dailyStats/      {userId}/{YYYY-MM-DD}/{views, earnings}
```

---

## 🚀 Deploy to Vercel

### Step 1 — Push code to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/adlinkfly-firebase
git push -u origin main
```

### Step 2 — Import on Vercel

1. Go to [vercel.com](https://vercel.com) → **New Project**
2. Import your GitHub repo
3. Framework Preset: **Other**
4. Root Directory: leave as `/`
5. Click **Deploy** (will fail — we need env vars first)

### Step 3 — Add Environment Variables on Vercel

Go to your Vercel project → **Settings → Environment Variables**. Add:

| Key | Value |
|-----|-------|
| `FIREBASE_DATABASE_URL` | `https://YOUR_PROJECT-default-rtdb.firebaseio.com` |
| `FIREBASE_SERVICE_ACCOUNT` | Paste the full content of `firebase-service-account.json` as a single-line JSON string |
| `SESSION_SECRET` | Any long random string |
| `SITE_URL` | `https://YOUR_VERCEL_DOMAIN.vercel.app` |
| `CPM_RATE` | `0.40` |
| `MIN_WITHDRAWAL` | `5` |
| `REFERRAL_RATE` | `20` |

**How to convert service account JSON to single line:**

```bash
# Linux/Mac:
cat firebase-service-account.json | tr -d '\n'

# Or use Node:
node -e "console.log(JSON.stringify(require('./firebase-service-account.json')))"
```

Paste the output as the value of `FIREBASE_SERVICE_ACCOUNT`.

### Step 4 — Redeploy

Vercel → Deployments → **Redeploy** (or push a new commit).

### Step 5 — Seed on Vercel (first time only)

Run this locally after setting env vars:

```bash
# Set env vars locally, then:
node seed.js
```

Or set them in your local `.env` and run `node seed.js` — the seed writes to Firebase directly.

---

## 🔌 API Usage

```
GET /api/v2?api=YOUR_TOKEN&url=https://example.com
GET /api/v2?api=YOUR_TOKEN&url=https://example.com&alias=mylink
GET /api/v2?api=YOUR_TOKEN&url=https://example.com&type=0    # no ads
GET /api/v2?api=YOUR_TOKEN&url=https://example.com&type=1    # with ads
```

**Response:**
```json
{
  "status": "success",
  "shortenedUrl": "https://yoursite.com/AbCd3F",
  "shortCode": "AbCd3F",
  "originalUrl": "https://example.com",
  "type": "interstitial"
}
```

---

## 🔑 Admin Panel

After seeding: go to `/admin`  
Login: `admin@adlinkfly.com` / `admin123`

**Admin features:**
- Dashboard with total users, links, clicks, earnings
- Manage users (activate/suspend/delete)
- View & manage all links
- Approve/reject withdrawal requests (with auto-refund on reject)
- Site settings: CPM rate, min withdrawal, referral %, ad script, announcement

---

## 📁 Project Structure

```
adlinkfly-firebase/
├── app.js                   # Express app + Firebase init
├── seed.js                  # Seeds admin user + default settings
├── package.json
├── vercel.json
├── .env.example
├── .gitignore
├── firebase-service-account.json  ← place here (gitignored)
│
├── models/
│   ├── firebase.js          # Firebase connection helper
│   ├── User.js              # User CRUD + indexes
│   ├── Link.js              # Link CRUD + indexes
│   ├── Click.js             # Click tracking + daily aggregation
│   ├── Withdrawal.js        # Withdrawal requests
│   └── Settings.js          # Site settings singleton
│
├── routes/
│   ├── auth.js              # Login, Register, Logout
│   ├── dashboard.js         # Dashboard + chart data
│   ├── links.js             # Link CRUD + stats
│   ├── tools.js             # Quick Link, Mass Shrinker, etc.
│   ├── apiRoute.js          # Public REST API v2
│   ├── redirect.js          # Short URL redirect + click tracking
│   ├── withdraw.js          # Withdrawal requests
│   ├── referrals.js         # Referral system
│   ├── statistics.js        # Monthly statistics page
│   ├── settings.js          # User profile/password
│   └── admin.js             # Admin panel (all features)
│
├── middleware/
│   ├── auth.js              # requireAuth, redirectIfAuth
│   └── helpers.js           # generateShortCode, isValidUrl
│
├── views/                   # EJS templates (same as original)
│   ├── layouts/             # main, auth, admin layouts
│   ├── auth/                # login, register
│   ├── links/               # manage, create, stats
│   ├── tools/               # quicklink, mass, fullpage, devapi
│   ├── settings/            # profile, password
│   ├── admin/               # dashboard, users, links, withdrawals, settings
│   ├── dashboard.ejs
│   ├── withdraw.ejs
│   ├── referrals.ejs
│   ├── statistics.ejs
│   ├── redirect.ejs         # Interstitial ad page
│   ├── home.ejs
│   └── 404.ejs
│
└── public/
    ├── css/style.css
    ├── css/admin.css
    └── js/main.js
```

---

## 🔧 Customization

| Setting | Where |
|---------|-------|
| CPM Rate | Admin → Settings or `.env` `CPM_RATE` |
| Ad Script | Admin → Settings → Ad Script field |
| Min Withdrawal | Admin → Settings or `.env` `MIN_WITHDRAWAL` |
| Referral % | Admin → Settings or `.env` `REFERRAL_RATE` |
| Site Name/URL | Admin → Settings |
| Announcement | Admin → Settings (shown on all pages) |

---

## 🗂️ Firebase Database Rules (Copy-Paste Ready)

Paste this in Firebase Console → Realtime Database → Rules:

```json
{
  "rules": {
    ".read": false,
    ".write": false,
    "users": {
      "$uid": { ".read": false, ".write": false }
    },
    "links": {
      "$linkId": { ".read": false, ".write": false }
    },
    "clicks": {
      "$clickId": { ".read": false, ".write": false }
    },
    "withdrawals": {
      "$wId": { ".read": false, ".write": false }
    },
    "settings": { ".read": false, ".write": false },
    "sessions": { ".read": false, ".write": false },
    "idx": { ".read": false, ".write": false }
  }
}
```

> **Note:** The Admin SDK (used by this app's backend) **ignores these rules** and always has full access. These rules only block unauthorized client-side requests.

---

## 🚨 Troubleshooting

**`Firebase credentials missing` error**
→ Make sure `firebase-service-account.json` is in the root folder, OR set `FIREBASE_SERVICE_ACCOUNT` env var.

**`FIREBASE_DATABASE_URL` not set**
→ Copy it from Firebase Console → Realtime Database → top of the page. Format: `https://PROJECT-default-rtdb.firebaseio.com`

**Sessions not persisting on Vercel**
→ Sessions are stored in Firebase under `/sessions`. Make sure `SESSION_SECRET` is set in Vercel env vars.

**Admin panel shows 0 users after seed**
→ The seed runs against your Firebase DB. Make sure `.env` has correct `FIREBASE_DATABASE_URL` and credentials before running `node seed.js`.

**`connect-session-firebase` error**
→ Run `npm install` again. Make sure `firebase-admin` version is `^12.x`.

---

*AdLinkFly Firebase Edition — Built for Vercel serverless deployment.*
