# Jukebox Platform - Project Status Report

**Date:** February 25, 2026
**Project:** Jukebox - Online Jukebox SaaS Platform
**Version:** 1.0.0 (MVP)
**Status:** Active Development

---

## 1. Executive Summary

Jukebox is a full-stack SaaS platform that transforms traditional bar jukeboxes into a digital, interactive music experience. Customers scan a QR code at the venue, browse songs, purchase credits via Pix or credit card, and queue songs to play on the venue's Android TV. Bar owners earn revenue from every song played, with automatic commission splitting between the platform, venue, and affiliates.

The platform is built as a monorepo with **3 applications** and **1 shared package**, using modern web technologies including React, Node.js, TypeScript, PostgreSQL, and Socket.IO for real-time communication.

---

## 2. Architecture Overview

```
jukebox/
├── apps/
│   ├── backend/          → Node.js/Express REST API + WebSocket server
│   ├── customer-pwa/     → React Progressive Web App (customer-facing)
│   └── admin-dashboard/  → React Admin Panel (management)
├── packages/
│   └── shared/           → Shared TypeScript types, constants, utilities
├── prisma/               → Database schema & migrations
├── deploy/               → Nginx, PM2, backup scripts
├── .github/workflows/    → CI/CD pipelines
└── docs/                 → Project documentation
```

---

## 3. Technology Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| **Runtime** | Node.js | ^20.0.0 |
| **Backend Framework** | Express.js | 4.21.0 |
| **Database** | PostgreSQL + Prisma ORM | Prisma 6.4.0 |
| **Frontend Framework** | React | 18.3.0 |
| **Build Tool** | Vite | 6.0.0 |
| **Styling** | Tailwind CSS | 3.4.0 |
| **State Management** | Zustand | 5.0.0 |
| **Real-Time** | Socket.IO | 4.8.0 |
| **Payments** | Stripe (cards) + Pix (Brazil) | Stripe 20.3.1 |
| **Authentication** | JWT | jsonwebtoken 9.0.2 |
| **Animations** | Framer Motion | 12.34.3 |
| **Charts** | Recharts | 2.13.0 |
| **i18n** | i18next | 25.8.13 |
| **Icons** | Lucide React | 0.575.0 |
| **Language** | TypeScript | 5.4.0 |
| **Testing** | Vitest | 2.1.9 |

---

## 4. Database Schema (17 Models)

### Core Data Models

| Model | Purpose | Key Fields |
|-------|---------|------------|
| **User** | Customer/staff accounts | email, name, phone, role, isActive |
| **Wallet** | Customer credit balance | balance (cents), userId |
| **Transaction** | Payment records | type, amount, status, paymentMethod |
| **Venue** | Bar/entertainment venue | name, address, city, state, ownerId |
| **Machine** | Physical jukebox device | name, deviceType, status, lastHeartbeat, apiKey |
| **MachineAlert** | Machine issue tracking | type, message, isResolved |
| **Song** | Music track catalog | title, duration, fileUrl, coverUrl |
| **Artist** | Music artist | name, imageUrl |
| **Album** | Music album | title, coverUrl, year |
| **Genre** | Music genre | name |
| **SongGenre** | Song-genre mapping | songId, genreId |
| **QueueItem** | Song queue entry | position, status, isSkipQueue |
| **SongPricing** | Venue-specific pricing | basePrice (200), skipQueuePrice (500) |
| **CommissionConfig** | Revenue split config | affiliateRate (20%), barOwnerRate (50%), platformRate (30%) |
| **Affiliate** | Referral partner | qrCode, commissionRate, isActive |
| **AffiliateEarning** | Affiliate earnings | amount, affiliateId, transactionId |
| **PlatformSetting** | System configuration | key, value |

### User Roles
- **ADMIN** — Full platform access
- **EMPLOYEE** — Venue staff with limited access
- **BAR_OWNER** — Venue owner with revenue access
- **CUSTOMER** — End user who purchases songs
- **AFFILIATE** — Referral partner earning commissions

---

## 5. Backend API (40+ Endpoints)

### Authentication (6 endpoints)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Customer registration |
| POST | `/api/auth/login` | Login with email/password |
| POST | `/api/auth/refresh` | Refresh JWT access token |
| GET | `/api/auth/me` | Get current user profile |
| PATCH | `/api/auth/me` | Update profile |
| POST | `/api/auth/change-password` | Change password |

### User Management (5 endpoints)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users` | List users (ADMIN) |
| GET | `/api/users/:id` | Get user details |
| PATCH | `/api/users/:id` | Update user |
| DELETE | `/api/users/:id` | Deactivate user |
| POST | `/api/users/create-staff` | Create staff member (ADMIN) |

### Music Catalog (9 endpoints)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/songs` | List/search songs |
| GET | `/api/songs/:id` | Get song details |
| POST | `/api/songs` | Create song (ADMIN) |
| PATCH | `/api/songs/:id` | Update song (ADMIN) |
| DELETE | `/api/songs/:id` | Deactivate song (ADMIN) |
| GET | `/api/songs/artists` | List artists |
| GET | `/api/songs/artists/:id` | Get artist with songs |
| GET | `/api/songs/genres` | List all genres |
| GET | `/api/songs/genres/:id/songs` | Songs by genre |

### Venue Management (8 endpoints)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/venues` | List venues |
| GET | `/api/venues/:id` | Venue details |
| POST | `/api/venues` | Create venue (ADMIN) |
| PATCH | `/api/venues/:id` | Update venue |
| GET | `/api/venues/:id/machines` | Venue machines |
| GET | `/api/venues/:id/stats` | Revenue statistics |
| PATCH | `/api/venues/:id/pricing` | Update song pricing |
| PATCH | `/api/venues/:id/commission` | Update commission rates |

### Machine Management (8 endpoints)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/machines` | List machines |
| GET | `/api/machines/:id/info` | Public machine info (QR landing) |
| GET | `/api/machines/:id` | Machine details |
| POST | `/api/machines` | Register machine (ADMIN) |
| PATCH | `/api/machines/:id` | Update machine |
| POST | `/api/machines/:id/heartbeat` | Machine health check |
| GET | `/api/machines/:id/alerts` | Machine alerts |
| PATCH | `/api/machines/alerts/:id/resolve` | Resolve alert |

### Payment & Wallet (6 endpoints)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/wallet/balance` | Get wallet balance |
| GET | `/api/wallet/transactions` | Transaction history |
| POST | `/api/wallet/topup/pix` | Generate Pix QR code |
| POST | `/api/wallet/topup/card` | Create Stripe payment |
| POST | `/api/wallet/webhooks/stripe` | Stripe webhook |
| POST | `/api/wallet/webhooks/pix` | Pix webhook |

### Queue Management (5 endpoints)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/queue/:machineId` | Get current queue |
| POST | `/api/queue/add` | Add song to queue (with payment) |
| POST | `/api/queue/skip` | Skip-queue song (premium) |
| DELETE | `/api/queue/:itemId` | Remove from queue |
| POST | `/api/queue/:machineId/clear` | Clear entire queue |

### Affiliate Management (10 endpoints)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/affiliates/my` | Own affiliate profile |
| GET | `/api/affiliates/my/earnings` | Own earnings |
| GET | `/api/affiliates/my/stats` | Own statistics |
| GET | `/api/affiliates/my/qrcode` | Own QR code/referral URL |
| GET | `/api/affiliates` | List affiliates |
| POST | `/api/affiliates` | Create affiliate |
| GET | `/api/affiliates/:id` | Affiliate details |
| PATCH | `/api/affiliates/:id` | Update affiliate |
| GET | `/api/affiliates/:id/earnings` | Affiliate earnings |
| GET | `/api/affiliates/:id/stats` | Affiliate statistics |

### Health Check
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Server status and uptime |

---

## 6. Real-Time WebSocket Events

### Player Events (Android TV <-> Server)
| Event | Direction | Description |
|-------|-----------|-------------|
| `player:song-started` | TV -> Server | Song begins playing |
| `player:song-finished` | TV -> Server | Song finished |
| `player:error` | TV -> Server | Playback error |
| `player:status` | TV -> Server | Heartbeat + status |
| `player:request-queue` | TV -> Server | Request queue items |
| `player:play-next` | Server -> TV | Instruct to play next song |

### Queue Events (Server -> All Clients)
| Event | Description |
|-------|-------------|
| `queue:updated` | Full queue sync |
| `queue:song-added` | New song added |
| `queue:song-playing` | Song now playing |
| `queue:song-finished` | Song completed |
| `queue:empty` | No more songs |

### Machine Events
| Event | Description |
|-------|-------------|
| `machine:status` | Status change broadcast |
| `machine:alert` | Alert notification |

### Payment Events
| Event | Description |
|-------|-------------|
| `payment:confirmed` | Payment successful |
| `payment:failed` | Payment failed |

---

## 7. Customer PWA (7 Pages)

### Design
- Dark luxury/nightclub theme with violet primary (#7c3aed), cyan (#06b6d4), and pink (#ec4899) accents
- Glass morphism cards with backdrop blur
- Animated gradient backgrounds with floating orbs
- Ambient Unsplash concert/nightclub imagery
- Framer Motion animations throughout
- Progressive Web App with offline support

### Pages

| Page | Route | Features |
|------|-------|----------|
| **Jukebox Landing** | `/j/:machineId` | QR code entry point, machine info display, animated vinyl logo, affiliate tracking |
| **Login** | `/login` | Email/password auth, nightclub hero image (80% opacity), spotlight animations, floating music icons |
| **Register** | `/register` | Multi-field form, hero section with nightclub image, password validation |
| **Songs** | `/songs` | Search with 300ms debounce, genre filter pills, song cards with pricing, bottom sheet for details, add to queue / skip queue |
| **Queue** | `/queue` | Real-time queue via WebSocket, now-playing with animated equalizer, wait time estimation, skip-queue indicator |
| **Wallet** | `/wallet` | Balance display, Pix QR code topup, transaction history, quick amount selection (R$5/10/20/50) |
| **Profile** | `/profile` | Concert header image, avatar with gradient, language toggle (PT/EN), logout |

### Internationalization
- **Portuguese (PT-BR)** -- Default language
- **English (EN)** -- Full translation
- 100+ translation keys covering all UI text

---

## 8. Admin Dashboard (9 Pages)

### Design
- Same dark theme as customer PWA
- Left sidebar navigation with role-based menu filtering
- Recharts for data visualization
- Real-time WebSocket connection indicator
- Glass morphism design system

### Pages

| Page | Route | Access | Features |
|------|-------|--------|----------|
| **Login** | `/login` | Public | Admin/staff auth with role verification |
| **Dashboard** | `/` | All roles | Real-time stats cards (5 metrics), machine status bar chart, availability rate, revenue summary |
| **Machines** | `/machines` | All roles | Filterable table, status indicators with glow, real-time status updates |
| **Machine Detail** | `/machines/:id` | All roles | Info card, real-time queue display, alert management with resolve action |
| **Venues** | `/venues` | ADMIN, EMPLOYEE | Venue table with machine counts, click to detail |
| **Venue Detail** | `/venues/:id` | ADMIN, EMPLOYEE, BAR_OWNER | Venue info, revenue stats, song pricing editor, commission config (ADMIN only) |
| **Revenue** | `/revenue` | ADMIN, BAR_OWNER | Password-gated, revenue stats cards, daily revenue line chart with 3 series |
| **Alerts** | `/alerts` | All roles | Filter (unresolved/resolved/all), alert type icons, resolve actions, real-time new alerts |
| **Users** | `/users` | ADMIN only | Create staff form, user table with role badges, role filter |

### Internationalization
- **Portuguese (PT-BR)** and **English (EN)**
- 200+ translation keys

---

## 9. Payment System

### Supported Methods

| Method | Provider | Status | Currency |
|--------|----------|--------|----------|
| **Pix** | EfiPay/Mercado Pago/Asaas | Implemented | BRL |
| **Credit Card** | Stripe | Implemented | BRL |
| **Debit Card** | Stripe | Implemented | BRL |

### Revenue Model

| Stakeholder | Share | Example (R$10 song) |
|-------------|-------|---------------------|
| Platform | 30% | R$3.00 |
| Bar Owner | 50% | R$5.00 |
| Affiliate | 20% | R$2.00 |

### Default Pricing
- **Song play**: R$2.00 (200 cents)
- **Skip queue**: R$5.00 (500 cents)
- Prices configurable per venue

### Affiliate Program
- Unique QR code per affiliate
- Automatic commission tracking
- Earnings dashboard with statistics (today/month/total)
- Referral bonus: 10% for 3 months

---

## 10. Security Features

| Feature | Implementation |
|---------|---------------|
| Authentication | JWT with 15-min access + 7-day refresh tokens |
| Password Security | bcrypt hashing (12 rounds) |
| HTTPS | Enforced via nginx + Let's Encrypt |
| Rate Limiting | 100 req/15min general, 10 req/15min auth, 5 req/60s payments |
| Input Validation | Zod schema validation on all endpoints |
| CORS | Configurable allowed origins |
| Security Headers | Helmet (HSTS, X-Frame-Options, X-Content-Type-Options, XSS) |
| Role-Based Access | RBAC on all protected routes |
| Webhook Verification | Stripe signature verification |
| SQL Injection Prevention | Prisma ORM with parameterized queries |
| Revenue Page | Additional password gate for financial data |

---

## 11. Deployment & Infrastructure

### Production Setup
- **Server**: PM2 process manager (fork mode, 500MB limit)
- **Reverse Proxy**: Nginx with SSL termination
- **Database**: PostgreSQL with daily backups (30-day retention)
- **Domain**: `api.jukebox.app`
- **WebSocket**: Dedicated nginx upgrade handling (86,400s timeout)

### CI/CD Pipelines (GitHub Actions)
- **CI**: TypeScript checking, backend tests (with PostgreSQL service), frontend builds
- **CD**: SSH deploy, git pull, dependency install, database migration, PM2 restart
- Triggers on push to `main` branch

### Environment Variables
- 16 configuration variables (DATABASE_URL, JWT secrets, Stripe keys, Pix API, CORS, etc.)
- Development defaults provided for local setup

---

## 12. Device Support

| Device | App | Status |
|--------|-----|--------|
| **Mobile (iOS/Android)** | Customer PWA | Current design target |
| **Android TV** | Player app | Planned (WebSocket integration ready) |
| **Desktop Browser** | Admin Dashboard | Fully supported |
| **Tablet** | Both apps | Responsive (basic support) |

**Supported Machine Types:** Android TV, Raspberry Pi, Chromecast

---

## 13. Development Workflow

### Available Commands
```bash
# Development servers
npm run dev:backend     # API on port 3000
npm run dev:pwa         # Customer PWA on port 5173
npm run dev:admin       # Admin Dashboard on port 5174

# Build
npm run build           # Build all apps

# Testing
npm run test            # All tests
npm run test:coverage   # Backend coverage report

# Database
npm run db:migrate      # Run Prisma migrations
npm run db:seed         # Seed database
npm run db:studio       # Visual database manager

# Linting
npm run lint            # ESLint all workspaces
```

---

## 14. Project Metrics

| Metric | Count |
|--------|-------|
| API Endpoints | 40+ |
| Database Models | 17 |
| WebSocket Events | 15 |
| Frontend Pages | 16 (7 PWA + 9 Admin) |
| React Components | 27 total |
| Translation Keys | 300+ (PT + EN) |
| State Store Methods | 23 (11 PWA + 12 Admin) |
| User Roles | 5 |

---

## 15. Current Status & Next Steps

### Completed (MVP)
- Full authentication system with JWT + refresh tokens
- Music catalog with search, genres, and artist filtering
- Real-time queue management via WebSocket
- Payment integration (Pix QR code + Stripe cards)
- Wallet system with balance tracking
- Commission calculation and affiliate tracking
- Machine monitoring with heartbeat and alerts
- Admin dashboard with charts and analytics
- Internationalization (Portuguese + English)
- Dark luxury UI theme with animations
- CI/CD pipeline and deployment configuration
- Database backups and nginx reverse proxy

### Planned (Post-MVP)
- Android TV player application
- TV-optimized customer interface (1920x1080 landscape)
- Paid silence feature
- Voice messages between customers
- Emoji reactions on queue items
- Offline playback caching on machines
- Advanced analytics and reporting
- Multi-currency support
