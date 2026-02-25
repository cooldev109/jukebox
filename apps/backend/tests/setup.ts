import { PrismaClient } from '@prisma/client';
import { beforeAll, beforeEach, afterAll } from 'vitest';

const prisma = new PrismaClient({
  datasources: {
    db: { url: process.env.TEST_DATABASE_URL || process.env.DATABASE_URL },
  },
});

beforeAll(async () => {
  await prisma.$connect();
});

beforeEach(async () => {
  // Clean all tables between tests (order matters for FK constraints)
  // Single TRUNCATE to avoid deadlocks when tests run in parallel
  await prisma.$executeRawUnsafe(`
    TRUNCATE TABLE
      "AffiliateEarning",
      "Affiliate",
      "QueueItem",
      "Transaction",
      "Wallet",
      "SongGenre",
      "Song",
      "Album",
      "Artist",
      "Genre",
      "SongPricing",
      "CommissionConfig",
      "MachineAlert",
      "Machine",
      "Venue",
      "User",
      "PlatformSetting"
    CASCADE
  `);
});

afterAll(async () => {
  await prisma.$disconnect();
});

export { prisma };
