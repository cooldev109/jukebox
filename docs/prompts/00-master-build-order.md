# Jukebox MVP — Master Build Order

## Overview
This document defines the exact order in which the jukebox MVP should be built. Each prompt file in this folder corresponds to one module. Follow them in sequence — later modules depend on earlier ones.

## Build Sequence

### Phase 1: Foundation (Weeks 1-3)
| Step | Prompt File | Module | Depends On |
|------|-------------|--------|------------|
| 1 | `01-project-architecture.md` | Project setup, monorepo structure, shared types, Docker dev environment | Nothing |
| 2 | `02-database-schema.md` | PostgreSQL schema, migrations, seed data | Step 1 |
| 3 | `03-backend-api-core.md` | Node.js/Express server, auth, middleware, core REST APIs | Step 2 |

### Phase 2: Payments & Queue (Weeks 3-6)
| Step | Prompt File | Module | Depends On |
|------|-------------|--------|------------|
| 4 | `04-payment-system.md` | Pix + Stripe integration, wallet/credits, transactions | Step 3 |
| 5 | `05-realtime-websocket.md` | WebSocket server, song queue engine, event broadcasting | Step 3 |

### Phase 3: Frontends (Weeks 6-10)
| Step | Prompt File | Module | Depends On |
|------|-------------|--------|------------|
| 6 | `06-customer-pwa.md` | Customer-facing PWA (React), QR code, song search, payment flow | Steps 4, 5 |
| 7 | `07-admin-dashboard.md` | Bar owner dashboard, monitoring, revenue, alerts | Steps 4, 5 |
| 8 | `08-affiliate-system.md` | Affiliate tracking, QR codes, commission dashboard | Step 7 |

### Phase 4: Player & Deployment (Weeks 10-14)
| Step | Prompt File | Module | Depends On |
|------|-------------|--------|------------|
| 9 | `09-android-tv-player.md` | Android TV app, offline cache, auto-recovery, heartbeat | Steps 5, 3 |
| 10 | `10-testing-deployment.md` | Test suites, CI/CD, cloud deployment, documentation | All above |

## Tech Stack Summary
- **Backend**: Node.js + Express.js + TypeScript
- **Database**: PostgreSQL + Prisma ORM
- **Real-time**: Socket.IO (WebSocket)
- **Frontend (PWA)**: React + TypeScript + Vite + Workbox (Service Workers)
- **Admin Dashboard**: React + TypeScript + Vite
- **Android TV Player**: Kotlin + ExoPlayer + Room DB
- **Payments**: Stripe (cards) + Pix (via EfiPay/Mercado Pago API)
- **Deployment**: Docker + Docker Compose (dev), AWS/DigitalOcean (prod)
- **CI/CD**: GitHub Actions
- **Monitoring**: Winston (logging) + health check endpoints

## Monorepo Structure
```
jukebox/
├── apps/
│   ├── backend/          # Node.js API server
│   ├── customer-pwa/     # React PWA for customers
│   ├── admin-dashboard/  # React app for bar owners
│   └── android-player/   # Kotlin Android TV app
├── packages/
│   └── shared/           # Shared TypeScript types, constants, utils
├── docker/
│   ├── docker-compose.yml
│   └── Dockerfile.*
├── docs/
│   └── prompts/          # These prompt files
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── .github/
│   └── workflows/
├── package.json          # Root workspace config
└── turbo.json            # Turborepo config (optional)
```

## Key Design Decisions
1. **TypeScript everywhere** (backend + frontends) for type safety across the stack
2. **Prisma ORM** instead of raw SQL — type-safe queries, easy migrations, good DX
3. **Socket.IO** over raw WebSocket — built-in reconnection, rooms, namespaces
4. **Vite** for frontend builds — fast HMR, good PWA plugin ecosystem
5. **ExoPlayer** for Android TV — industry standard, gapless playback, offline support
6. **Multi-tenant by venue_id** — single database, row-level isolation, not separate DBs
7. **JWT auth** with refresh tokens — stateless, works for PWA and admin dashboard
8. **Event-driven queue** — all queue mutations emit events via WebSocket for real-time sync
