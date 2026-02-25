# Prompt 02 — Database Schema & Migrations

## Context
You are building the database layer for a jukebox SaaS platform. The system supports multiple venues (bars), each with one or more jukebox machines. Customers pay for songs, affiliates earn commissions, and bar owners monitor everything. The database must support multi-tenancy at the row level (all venues share one database, isolated by `venue_id`).

## Prerequisites
- Prompt 01 completed (monorepo, Prisma installed, PostgreSQL running via Docker)

## Task
Design and implement the complete PostgreSQL schema using Prisma ORM. Create migrations and seed data for development.

## Database Schema

### Table: `users`
```prisma
model User {
  id            String    @id @default(uuid())
  email         String    @unique
  phone         String?   @unique
  passwordHash  String
  name          String
  role          UserRole
  avatarUrl     String?
  isActive      Boolean   @default(true)
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  // Relations
  wallet        Wallet?
  venue         Venue?        @relation("VenueOwner")  // for BAR_OWNER
  employeeOf    Venue?        @relation("VenueEmployees", fields: [employeeVenueId], references: [id])
  employeeVenueId String?
  affiliate     Affiliate?
  transactions  Transaction[]
  queueItems    QueueItem[]

  @@index([role])
  @@index([email])
}

enum UserRole {
  ADMIN
  EMPLOYEE
  BAR_OWNER
  CUSTOMER
  AFFILIATE
}
```

### Table: `venues` (bars/clubs)
```prisma
model Venue {
  id            String    @id @default(uuid())
  name          String
  address       String?
  city          String?
  state         String?
  country       String    @default("BR")
  phone         String?
  isActive      Boolean   @default(true)
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  // Relations
  ownerId       String    @unique
  owner         User      @relation("VenueOwner", fields: [ownerId], references: [id])
  employees     User[]    @relation("VenueEmployees")
  machines      Machine[]
  songPricing   SongPricing[]
  affiliates    Affiliate[]
  commissionConfig CommissionConfig?

  @@index([city, state, country])
}
```

### Table: `machines` (jukebox devices)
```prisma
model Machine {
  id            String        @id @default(uuid())
  name          String        // e.g., "Jukebox 1 - Main Bar"
  deviceType    DeviceType    @default(ANDROID_TV)
  status        MachineStatus @default(OFFLINE)
  lastHeartbeat DateTime?
  ipAddress     String?
  appVersion    String?
  isActive      Boolean       @default(true)
  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt

  // Relations
  venueId       String
  venue         Venue         @relation(fields: [venueId], references: [id])
  queueItems    QueueItem[]
  machineAlerts MachineAlert[]

  @@index([venueId])
  @@index([status])
}

enum DeviceType {
  ANDROID_TV
  RASPBERRY_PI
  CHROMECAST
}

enum MachineStatus {
  ONLINE
  OFFLINE
  ERROR
  MAINTENANCE
}
```

### Table: `machine_alerts`
```prisma
model MachineAlert {
  id          String      @id @default(uuid())
  type        AlertType
  message     String
  isResolved  Boolean     @default(false)
  resolvedAt  DateTime?
  createdAt   DateTime    @default(now())

  machineId   String
  machine     Machine     @relation(fields: [machineId], references: [id])

  @@index([machineId, isResolved])
}

enum AlertType {
  OFFLINE
  AUDIO_FAILURE
  PAYMENT_ERROR
  STORAGE_LOW
  APP_CRASH
}
```

### Table: `songs`
```prisma
model Song {
  id            String    @id @default(uuid())
  title         String
  duration      Int       // seconds
  fileUrl       String    // URL to audio file in cloud storage
  videoUrl      String?   // URL to music video (optional)
  coverUrl      String?   // Album cover art URL
  fileSize      Int       // bytes, for cache management
  isActive      Boolean   @default(true)
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  // Relations
  artistId      String
  artist        Artist    @relation(fields: [artistId], references: [id])
  albumId       String?
  album         Album?    @relation(fields: [albumId], references: [id])
  genres        SongGenre[]
  queueItems    QueueItem[]

  @@index([title])
  @@index([artistId])
}
```

### Table: `artists`
```prisma
model Artist {
  id        String   @id @default(uuid())
  name      String
  imageUrl  String?
  createdAt DateTime @default(now())

  songs     Song[]
  albums    Album[]

  @@index([name])
}
```

### Table: `albums`
```prisma
model Album {
  id        String   @id @default(uuid())
  title     String
  coverUrl  String?
  year      Int?
  createdAt DateTime @default(now())

  artistId  String
  artist    Artist   @relation(fields: [artistId], references: [id])
  songs     Song[]

  @@index([artistId])
}
```

### Table: `genres`
```prisma
model Genre {
  id    String      @id @default(uuid())
  name  String      @unique  // e.g., "Sertanejo", "Funk", "Rock"
  songs SongGenre[]
}

model SongGenre {
  songId  String
  genreId String
  song    Song   @relation(fields: [songId], references: [id])
  genre   Genre  @relation(fields: [genreId], references: [id])

  @@id([songId, genreId])
}
```

### Table: `song_pricing` (per-venue configurable pricing)
```prisma
model SongPricing {
  id            String   @id @default(uuid())
  basePrice     Int      // in cents (BRL). e.g., 200 = R$2.00
  skipQueuePrice Int     // price to skip queue
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  venueId       String
  venue         Venue    @relation(fields: [venueId], references: [id])

  @@unique([venueId])
}
```

### Table: `wallets` (customer credit system)
```prisma
model Wallet {
  id            String   @id @default(uuid())
  balance       Int      @default(0)  // in cents (BRL)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  userId        String   @unique
  user          User     @relation(fields: [userId], references: [id])
  transactions  Transaction[]
}
```

### Table: `transactions`
```prisma
model Transaction {
  id              String            @id @default(uuid())
  type            TransactionType
  amount          Int               // in cents, always positive
  status          TransactionStatus @default(PENDING)
  paymentMethod   PaymentMethod?
  externalId      String?           // Stripe/Pix transaction ID
  description     String?
  metadata        Json?             // Flexible field for extra data
  createdAt       DateTime          @default(now())
  updatedAt       DateTime          @updatedAt

  userId          String
  user            User              @relation(fields: [userId], references: [id])
  walletId        String?
  wallet          Wallet?           @relation(fields: [walletId], references: [id])
  affiliateEarning AffiliateEarning?

  @@index([userId, createdAt])
  @@index([status])
  @@index([externalId])
}

enum TransactionType {
  CREDIT_PURCHASE   // Customer tops up wallet
  SONG_PAYMENT      // Customer pays for a song
  SKIP_QUEUE        // Customer pays to skip queue
  REFUND            // Refund to wallet
  COMMISSION_PAYOUT // Affiliate commission payout
}

enum TransactionStatus {
  PENDING
  COMPLETED
  FAILED
  REFUNDED
}

enum PaymentMethod {
  PIX
  CREDIT_CARD
  DEBIT_CARD
  WALLET      // Paid from wallet balance
}
```

### Table: `queue_items` (song queue per machine)
```prisma
model QueueItem {
  id            String      @id @default(uuid())
  position      Int         // Order in queue
  status        QueueStatus @default(WAITING)
  isSkipQueue   Boolean     @default(false)
  playedAt      DateTime?
  createdAt     DateTime    @default(now())

  songId        String
  song          Song        @relation(fields: [songId], references: [id])
  machineId     String
  machine       Machine     @relation(fields: [machineId], references: [id])
  userId        String
  user          User        @relation(fields: [userId], references: [id])

  @@index([machineId, status, position])
  @@index([userId])
}

enum QueueStatus {
  WAITING
  PLAYING
  PLAYED
  SKIPPED
  CANCELLED
}
```

### Table: `affiliates`
```prisma
model Affiliate {
  id              String    @id @default(uuid())
  qrCode          String    @unique  // Unique QR/referral code
  commissionRate  Float     @default(0.20)  // 20% default
  isActive        Boolean   @default(true)
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  userId          String    @unique
  user            User      @relation(fields: [userId], references: [id])
  venueId         String
  venue           Venue     @relation(fields: [venueId], references: [id])
  earnings        AffiliateEarning[]

  @@index([venueId])
  @@index([qrCode])
}
```

### Table: `affiliate_earnings`
```prisma
model AffiliateEarning {
  id            String   @id @default(uuid())
  amount        Int      // in cents
  createdAt     DateTime @default(now())

  affiliateId   String
  affiliate     Affiliate @relation(fields: [affiliateId], references: [id])
  transactionId String   @unique
  transaction   Transaction @relation(fields: [transactionId], references: [id])

  @@index([affiliateId, createdAt])
}
```

### Table: `commission_configs` (per-venue commission settings)
```prisma
model CommissionConfig {
  id                    String   @id @default(uuid())
  affiliateRate         Float    @default(0.20)  // Default affiliate %
  barOwnerRate          Float    @default(0.50)  // Bar owner's share %
  platformRate          Float    @default(0.30)  // Platform (admin) share %
  referralBonusRate     Float    @default(0.10)  // Bonus for referring new venues
  referralBonusMonths   Int      @default(3)     // Duration of referral bonus
  createdAt             DateTime @default(now())
  updatedAt             DateTime @updatedAt

  venueId               String   @unique
  venue                 Venue    @relation(fields: [venueId], references: [id])
}
```

## Seed Data

Create a seed script (`prisma/seed.ts`) that populates:

1. **Admin user**: email `admin@jukebox.com`, password `admin123` (hashed with bcrypt)
2. **Sample venue**: "Bar do Zé" in São Paulo
3. **Bar owner user**: linked to the venue
4. **Sample machine**: Android TV, status ONLINE
5. **5 genres**: Sertanejo, Funk, Rock, Pop, MPB
6. **3 sample artists** with 5 songs each (use placeholder file URLs)
7. **Song pricing** for the venue: R$2.00 per song, R$5.00 for skip queue
8. **Commission config**: 20% affiliate, 50% bar owner, 30% platform
9. **1 sample customer** with R$20.00 wallet balance
10. **1 sample affiliate** linked to the venue

## Migrations

- Generate initial migration: `npx prisma migrate dev --name init`
- Ensure migration is idempotent and can be run from scratch

## Requirements

### Prisma Configuration
```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

### Prisma Client Singleton
Create `apps/backend/src/config/database.ts`:
```typescript
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma || new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export default prisma;
```

## Acceptance Criteria
- [ ] `npx prisma migrate dev` runs successfully and creates all tables
- [ ] `npx prisma db seed` populates the database with test data
- [ ] All relations and indexes are correctly created
- [ ] `npx prisma studio` shows all tables with seed data
- [ ] Foreign key constraints enforce referential integrity
- [ ] All monetary values stored as integers (cents) to avoid floating point issues
- [ ] UUIDs used for all primary keys

## Do NOT
- Do not implement API endpoints yet (that's prompt 03)
- Do not add tables for post-MVP features (WhatsApp, voice messages, etc.)
- Do not add full-text search indexes yet (optimize later)
