# Prompt 01 — Project Architecture & Setup

## Context
You are building a jukebox SaaS platform for bars and entertainment venues. Customers select and pay for songs via a PWA on their phones. Bar owners manage their machines via an admin dashboard. An Android TV app plays the music. A Node.js backend orchestrates everything.

## Task
Set up the complete monorepo project structure with all foundational configuration. This is the skeleton that every other module builds on.

## Requirements

### 1. Initialize Monorepo
- Create a monorepo using npm workspaces (or pnpm workspaces).
- Structure:
```
jukebox/
├── apps/
│   ├── backend/
│   ├── customer-pwa/
│   └── admin-dashboard/
├── packages/
│   └── shared/
├── docker/
├── prisma/
├── .github/workflows/
├── package.json
├── tsconfig.base.json
└── .env.example
```
- The `android-player/` app lives in `apps/` but is a separate Kotlin/Gradle project, not managed by npm.

### 2. Backend Skeleton (`apps/backend/`)
- Node.js + Express.js + TypeScript
- Folder structure:
```
backend/
├── src/
│   ├── config/          # env vars, database config, constants
│   │   ├── env.ts       # Validated env loading (using zod)
│   │   └── database.ts  # Prisma client singleton
│   ├── middleware/       # auth, error handler, rate limiter, validation
│   │   ├── auth.ts
│   │   ├── errorHandler.ts
│   │   ├── rateLimiter.ts
│   │   └── validate.ts
│   ├── modules/         # Feature modules (each has routes, controller, service)
│   │   ├── auth/
│   │   ├── songs/
│   │   ├── queue/
│   │   ├── payments/
│   │   ├── venues/
│   │   ├── machines/
│   │   └── users/
│   ├── websocket/       # Socket.IO setup and event handlers
│   ├── utils/           # Helpers (logger, pagination, etc.)
│   ├── types/           # Backend-specific types
│   ├── app.ts           # Express app setup
│   └── server.ts        # Entry point (starts HTTP + WebSocket)
├── tests/
├── package.json
└── tsconfig.json
```
- Each module follows this pattern:
```
modules/auth/
├── auth.routes.ts      # Express router
├── auth.controller.ts  # Request handling
├── auth.service.ts     # Business logic
└── auth.validation.ts  # Zod schemas for request validation
```
- Use `zod` for request validation and env parsing.
- Use `winston` for structured logging.
- Use `helmet`, `cors`, and `express-rate-limit` for security.
- Create a global error handler middleware that catches all errors and returns consistent JSON responses.

### 3. Frontend Skeleton — Customer PWA (`apps/customer-pwa/`)
- React + TypeScript + Vite
- Initialize with `npm create vite@latest customer-pwa -- --template react-ts`
- Add PWA support via `vite-plugin-pwa` (configure later, just install now)
- Folder structure:
```
customer-pwa/
├── src/
│   ├── components/      # Reusable UI components
│   ├── pages/           # Page-level components
│   ├── hooks/           # Custom React hooks
│   ├── services/        # API client, WebSocket client
│   ├── store/           # State management (Zustand)
│   ├── types/           # Frontend types (import shared types too)
│   ├── utils/           # Helpers
│   ├── App.tsx
│   └── main.tsx
├── public/
│   ├── manifest.json    # PWA manifest
│   └── icons/           # App icons
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```
- Use `zustand` for state management (lightweight, no boilerplate).
- Use `axios` for HTTP requests.
- Use `react-router-dom` v6 for routing.
- Use `socket.io-client` for WebSocket connection.

### 4. Frontend Skeleton — Admin Dashboard (`apps/admin-dashboard/`)
- Same tech stack as customer PWA (React + TypeScript + Vite).
- Same folder structure but tailored for admin features.
- Separate app because it has different auth flow, layout, and deployment target.

### 5. Shared Package (`packages/shared/`)
- TypeScript library consumed by both backend and frontends.
- Contains:
```
shared/
├── src/
│   ├── types/
│   │   ├── user.ts        # UserRole enum, User interfaces
│   │   ├── song.ts        # Song, Genre, Album interfaces
│   │   ├── queue.ts       # QueueItem, QueueEvent types
│   │   ├── payment.ts     # Transaction, Wallet, PaymentMethod types
│   │   ├── venue.ts       # Venue, Machine interfaces
│   │   ├── affiliate.ts   # Affiliate, Commission types
│   │   └── index.ts       # Re-exports
│   ├── constants/
│   │   ├── roles.ts       # USER_ROLES: admin, employee, bar_owner, customer, affiliate
│   │   ├── events.ts      # WebSocket event names
│   │   ├── status.ts      # Machine statuses, payment statuses
│   │   └── index.ts
│   ├── utils/
│   │   ├── currency.ts    # Format BRL, cents conversion
│   │   └── validation.ts  # Shared zod schemas (email, phone, etc.)
│   └── index.ts
├── package.json
└── tsconfig.json
```
- Define user roles as:
```typescript
export enum UserRole {
  ADMIN = 'admin',           // Machine network owner
  EMPLOYEE = 'employee',     // Admin's field staff
  BAR_OWNER = 'bar_owner',   // Venue owner
  CUSTOMER = 'customer',     // End user selecting songs
  AFFILIATE = 'affiliate',   // Promoter (waitress, bartender)
}
```

### 6. Docker Development Environment (`docker/`)
- Create `docker-compose.yml` with:
  - `postgres` service (PostgreSQL 16, port 5432, persistent volume)
  - `redis` service (for rate limiting and session cache, port 6379)
  - `backend` service (Node.js app, port 3000, hot reload with volume mount)
- Create `.env.example` with all required environment variables:
```env
# Database
DATABASE_URL=postgresql://jukebox:jukebox@localhost:5432/jukebox

# Redis
REDIS_URL=redis://localhost:6379

# Auth
JWT_SECRET=your-secret-key-change-in-production
JWT_REFRESH_SECRET=your-refresh-secret-change-in-production
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Payments
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
PIX_API_KEY=your-pix-api-key
PIX_API_URL=https://api.efipay.com.br

# App
NODE_ENV=development
PORT=3000
CORS_ORIGIN=http://localhost:5173
LOG_LEVEL=debug

# WebSocket
WS_PING_INTERVAL=25000
WS_PING_TIMEOUT=5000
```

### 7. Base TypeScript Configuration
- Create `tsconfig.base.json` at root with strict settings:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  }
}
```
- Each app extends this with its own overrides.

### 8. Git Configuration
- Create `.gitignore` covering:
  - `node_modules/`, `dist/`, `build/`
  - `.env` (but NOT `.env.example`)
  - Android build artifacts (`*.apk`, `.gradle/`, `local.properties`)
  - IDE files (`.vscode/`, `.idea/`)
  - OS files (`.DS_Store`, `Thumbs.db`)

## Acceptance Criteria
- [ ] Running `npm install` at root installs all workspace dependencies
- [ ] `packages/shared` can be imported from both `apps/backend` and `apps/customer-pwa`
- [ ] `docker compose up` starts PostgreSQL and Redis
- [ ] Backend starts with `npm run dev` and responds to `GET /health` with `{ status: "ok" }`
- [ ] Customer PWA starts with `npm run dev` and renders a placeholder page
- [ ] Admin dashboard starts with `npm run dev` and renders a placeholder page
- [ ] All TypeScript compilation passes with zero errors
- [ ] `.env.example` documents all required environment variables

## Do NOT
- Do not implement any business logic yet — just the skeleton and wiring
- Do not set up the Android TV project yet (that's prompt 09)
- Do not install payment SDKs yet (that's prompt 04)
- Do not configure CI/CD yet (that's prompt 10)
