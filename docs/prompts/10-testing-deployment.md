# Prompt 10 — Testing, CI/CD & Deployment

## Context
All application components are built (prompts 01-09). Now set up comprehensive testing, CI/CD pipelines, and deploy to production.

## Prerequisites
- All prompts (01-09) completed
- GitHub repository set up
- Cloud provider account (DigitalOcean, AWS, or similar)
- Domain name configured

## Task
Write tests for all critical paths, set up automated CI/CD, and deploy the entire system to production.

## Testing Strategy

### Backend Tests

#### Unit Tests (`apps/backend/tests/unit/`)

Test business logic in isolation (mock Prisma, external APIs):

**Auth Service:**
```typescript
describe('AuthService', () => {
  it('should hash password on registration')
  it('should create wallet for new customer')
  it('should reject duplicate email registration')
  it('should return JWT with correct payload on login')
  it('should reject invalid password')
  it('should refresh access token with valid refresh token')
  it('should reject expired refresh token')
});
```

**Payment Service:**
```typescript
describe('PaymentService', () => {
  it('should create Pix charge with correct amount')
  it('should create Stripe PaymentIntent with correct amount')
  it('should reject top-up below minimum amount (R$1.00)')
  it('should reject top-up above maximum amount (R$500.00)')
  it('should credit wallet on successful Pix webhook')
  it('should credit wallet on successful Stripe webhook')
  it('should not double-credit on duplicate webhook (idempotency)')
  it('should reject webhook with invalid signature')
});
```

**Queue Service:**
```typescript
describe('QueueService', () => {
  it('should add song to end of queue')
  it('should add skip-queue song after currently playing')
  it('should shift positions when skip-queue is used')
  it('should advance to next song when current finishes')
  it('should emit queue-empty when no more songs')
  it('should return correct queue order')
});
```

**Song Purchase:**
```typescript
describe('SongPurchase', () => {
  it('should deduct wallet balance on purchase')
  it('should reject purchase with insufficient balance')
  it('should create transaction record')
  it('should calculate affiliate commission correctly')
  it('should not create commission without affiliate code')
  it('should handle concurrent purchases atomically')
});
```

**Commission Service:**
```typescript
describe('CommissionService', () => {
  it('should split revenue according to venue config')
  it('should calculate affiliate commission correctly')
  it('should handle 0% affiliate rate (no affiliate)')
  it('should round commission to integer cents')
});
```

#### Integration Tests (`apps/backend/tests/integration/`)

Test API endpoints with real database (use test database):

```typescript
describe('POST /api/auth/register', () => {
  it('should create user and return tokens — 201')
  it('should reject invalid email — 400')
  it('should reject duplicate email — 409')
  it('should create wallet for customer role')
});

describe('GET /api/songs', () => {
  it('should return paginated songs — 200')
  it('should search by song title')
  it('should search by artist name')
  it('should filter by genre')
  it('should require authentication — 401')
});

describe('POST /api/queue/add', () => {
  it('should add song and deduct wallet — 201')
  it('should reject insufficient balance — 402')
  it('should require valid machineId — 404')
  it('should require authentication — 401')
});

describe('POST /api/wallet/topup/pix', () => {
  it('should generate Pix QR code — 201')
  it('should reject amount below minimum — 400')
});

describe('GET /api/venues/:id/stats', () => {
  it('should return revenue stats for admin — 200')
  it('should return own venue stats for bar owner — 200')
  it('should reject access for other bar owner — 403')
  it('should reject access for customer — 403')
});

describe('Machine Heartbeat', () => {
  it('should update machine status to ONLINE')
  it('should update lastHeartbeat timestamp')
  it('should reject invalid machine API key — 401')
});
```

#### WebSocket Tests (`apps/backend/tests/websocket/`)

```typescript
describe('WebSocket Queue Events', () => {
  it('should broadcast queue:updated when song is added')
  it('should send player:play-next when queue has items')
  it('should send queue-empty when queue is exhausted')
  it('should only broadcast to correct machine room')
  it('should reject unauthenticated connections')
});
```

### Test Configuration

```typescript
// tests/setup.ts
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  datasources: { db: { url: process.env.TEST_DATABASE_URL } },
});

beforeAll(async () => {
  // Run migrations on test DB
  await prisma.$executeRaw`CREATE SCHEMA IF NOT EXISTS test`;
});

beforeEach(async () => {
  // Clean all tables between tests
  const tables = await prisma.$queryRaw`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public'
  `;
  for (const { tablename } of tables) {
    await prisma.$executeRawUnsafe(`TRUNCATE TABLE "${tablename}" CASCADE`);
  }
});

afterAll(async () => {
  await prisma.$disconnect();
});
```

**Test runner:** Jest or Vitest
```json
// package.json (backend)
{
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest",
    "test:coverage": "vitest run --coverage"
  }
}
```

### Frontend Tests (`apps/customer-pwa/tests/`)

Use Vitest + React Testing Library:

```typescript
describe('SongsPage', () => {
  it('should render song list')
  it('should filter songs by search input')
  it('should filter by genre chip selection')
  it('should show song detail modal on click')
  it('should show insufficient balance warning')
});

describe('WalletPage', () => {
  it('should display current balance')
  it('should show transaction history')
  it('should navigate to top-up page')
});

describe('QueuePage', () => {
  it('should display current queue')
  it('should highlight now playing song')
  it('should update in real-time on WebSocket event')
});

describe('TopupPage', () => {
  it('should show amount selection buttons')
  it('should show Pix QR code after selection')
  it('should show Stripe card form')
});
```

### Critical Path E2E Tests

Use Playwright for end-to-end testing of the most critical flow:

```typescript
describe('Customer Journey', () => {
  it('should complete full flow: register → browse → top-up → play song', async () => {
    // 1. Open QR landing page
    await page.goto('/j/test-machine-id');

    // 2. Register
    await page.click('text=Register');
    await page.fill('[name=email]', 'test@example.com');
    await page.fill('[name=name]', 'Test User');
    await page.fill('[name=password]', 'password123');
    await page.fill('[name=confirmPassword]', 'password123');
    await page.click('button[type=submit]');

    // 3. Verify redirect to songs page
    await expect(page).toHaveURL('/songs');

    // 4. Search for a song
    await page.fill('[placeholder*=Search]', 'Evidências');
    await expect(page.locator('.song-card')).toHaveCount(1);

    // 5. Try to play (should show insufficient balance)
    await page.click('.song-card');
    await page.click('text=Add to Queue');
    await expect(page.locator('text=Insufficient balance')).toBeVisible();

    // 6. Top up wallet (mock Pix webhook)
    await page.click('text=Add Credits');
    await page.click('text=R$20');
    await page.click('text=Pix');
    // Simulate webhook confirmation via API
    await simulatePixPayment(transactionId);

    // 7. Now play the song
    await page.goto('/songs');
    await page.fill('[placeholder*=Search]', 'Evidências');
    await page.click('.song-card');
    await page.click('text=Add to Queue');
    await expect(page.locator('text=Added to queue')).toBeVisible();
  });
});
```

## CI/CD Pipeline (GitHub Actions)

### `.github/workflows/ci.yml`
```yaml
name: CI

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  backend-tests:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_USER: test
          POSTGRES_PASSWORD: test
          POSTGRES_DB: jukebox_test
        ports: ['5432:5432']
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npx prisma migrate deploy
        env:
          DATABASE_URL: postgresql://test:test@localhost:5432/jukebox_test
      - run: npm run test --workspace=apps/backend
        env:
          DATABASE_URL: postgresql://test:test@localhost:5432/jukebox_test
          JWT_SECRET: test-secret
          JWT_REFRESH_SECRET: test-refresh-secret
          NODE_ENV: test

  frontend-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npm run test --workspace=apps/customer-pwa
      - run: npm run test --workspace=apps/admin-dashboard

  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npm run lint --workspace=apps/backend
      - run: npm run lint --workspace=apps/customer-pwa
      - run: npm run lint --workspace=apps/admin-dashboard

  type-check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npx tsc --noEmit --workspace=apps/backend
      - run: npx tsc --noEmit --workspace=apps/customer-pwa
      - run: npx tsc --noEmit --workspace=apps/admin-dashboard

  build:
    runs-on: ubuntu-latest
    needs: [backend-tests, frontend-tests, lint, type-check]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npm run build --workspace=apps/customer-pwa
      - run: npm run build --workspace=apps/admin-dashboard
      - run: npm run build --workspace=apps/backend
```

### `.github/workflows/deploy.yml`
```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy-backend:
    runs-on: ubuntu-latest
    needs: [build]  # From CI workflow
    steps:
      - uses: actions/checkout@v4
      - name: Deploy to server via SSH
        uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.SERVER_HOST }}
          username: ${{ secrets.SERVER_USER }}
          key: ${{ secrets.SSH_PRIVATE_KEY }}
          script: |
            cd /app/jukebox
            git pull origin main
            npm ci --production
            npx prisma migrate deploy
            pm2 restart jukebox-backend

  deploy-pwa:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci && npm run build --workspace=apps/customer-pwa
      - name: Deploy to Vercel/Netlify
        # Use appropriate deployment action

  deploy-admin:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci && npm run build --workspace=apps/admin-dashboard
      - name: Deploy to Vercel/Netlify
        # Use appropriate deployment action
```

## Production Deployment

### Server Setup (DigitalOcean Droplet or AWS EC2)

**Recommended specs (MVP):**
- 2 vCPU, 4GB RAM, 80GB SSD
- Ubuntu 22.04 LTS
- PostgreSQL 16 (managed or self-hosted)
- Node.js 20 LTS
- Nginx as reverse proxy
- PM2 for process management
- Let's Encrypt for SSL

### Nginx Configuration
```nginx
# /etc/nginx/sites-available/jukebox-api
server {
    listen 443 ssl http2;
    server_name api.jukebox.app;

    ssl_certificate /etc/letsencrypt/live/api.jukebox.app/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.jukebox.app/privkey.pem;

    # API routes
    location /api/ {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # WebSocket
    location /socket.io/ {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_read_timeout 86400;
    }

    # Stripe webhook (raw body needed)
    location /api/wallet/webhooks/stripe {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### PM2 Configuration
```json
// ecosystem.config.js
{
  "apps": [{
    "name": "jukebox-backend",
    "script": "dist/server.js",
    "cwd": "/app/jukebox/apps/backend",
    "instances": 1,
    "exec_mode": "fork",
    "env_production": {
      "NODE_ENV": "production",
      "PORT": 3000
    },
    "max_memory_restart": "500M",
    "error_file": "/var/log/jukebox/error.log",
    "out_file": "/var/log/jukebox/out.log",
    "merge_logs": true
  }]
}
```

### Database Backup
```bash
# Cron job: daily PostgreSQL backup
0 3 * * * pg_dump -U jukebox jukebox | gzip > /backups/jukebox_$(date +\%Y\%m\%d).sql.gz

# Keep last 30 days
find /backups -name "jukebox_*.sql.gz" -mtime +30 -delete
```

### Environment Variables (Production)
```env
NODE_ENV=production
PORT=3000
DATABASE_URL=postgresql://jukebox:STRONG_PASSWORD@localhost:5432/jukebox
REDIS_URL=redis://localhost:6379
JWT_SECRET=GENERATE_RANDOM_64_CHAR_STRING
JWT_REFRESH_SECRET=GENERATE_DIFFERENT_RANDOM_64_CHAR_STRING
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
PIX_API_KEY=...
PIX_API_URL=...
CORS_ORIGIN=https://jukebox.app,https://admin.jukebox.app
LOG_LEVEL=info
APP_URL=https://jukebox.app
```

## Monitoring & Logging

### Application Logging (Winston)
```typescript
// Already in backend — ensure production config:
// - Log level: 'info' (not 'debug')
// - Write to files: /var/log/jukebox/app.log
// - JSON format for structured logging
// - Rotate logs daily, keep 14 days
```

### Health Check Endpoint
```
GET /health → { status: "ok", uptime: 12345, db: "connected", redis: "connected" }
GET /health/detailed → (admin only) { ...above, activeConnections: 42, machinesOnline: 15, queueSize: 8 }
```

### Uptime Monitoring
Set up a free uptime monitor (UptimeRobot, Betterstack) to ping `/health` every 60 seconds and alert on failures.

## Documentation

### Files to Create:

1. **README.md** (root) — Project overview, setup instructions, architecture diagram
2. **apps/backend/README.md** — API documentation, environment setup, migration commands
3. **apps/customer-pwa/README.md** — Frontend setup, build, deployment
4. **apps/admin-dashboard/README.md** — Admin app setup and deployment
5. **apps/android-player/README.md** — Android setup, build APK, device configuration
6. **docs/API.md** — Full API reference (all endpoints, request/response examples)
7. **docs/DEPLOYMENT.md** — Step-by-step production deployment guide
8. **docs/ARCHITECTURE.md** — System architecture, data flow diagrams

## Acceptance Criteria
- [ ] Backend unit tests pass with >80% coverage on business logic
- [ ] Backend integration tests pass for all critical endpoints
- [ ] Frontend component tests pass
- [ ] E2E test covers the complete customer journey
- [ ] CI pipeline runs on every push and PR
- [ ] All tests pass in CI before merge to main
- [ ] Backend deploys to production server
- [ ] PWA deploys and is accessible via HTTPS
- [ ] Admin dashboard deploys and is accessible via HTTPS
- [ ] WebSocket connections work through Nginx in production
- [ ] SSL certificates are valid
- [ ] Database backups run daily
- [ ] Health check endpoint responds correctly
- [ ] All documentation is complete

## Do NOT
- Do not set up horizontal scaling (single server is fine for MVP)
- Do not implement Redis adapter for Socket.IO (single instance for now)
- Do not set up CDN for static assets (premature optimization for MVP)
- Do not implement blue-green deployment (simple PM2 restart is fine)
- Do not set up monitoring dashboards (Grafana, etc.) — use logs and uptime checks for MVP
