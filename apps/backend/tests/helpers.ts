import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from './setup.js';

const JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-min10chars';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test-jwt-refresh-secret-min10';

export async function createTestUser(overrides: {
  email?: string;
  name?: string;
  role?: 'ADMIN' | 'CUSTOMER' | 'BAR_OWNER' | 'AFFILIATE' | 'EMPLOYEE';
  password?: string;
} = {}) {
  const password = overrides.password || 'password123';
  const passwordHash = await bcrypt.hash(password, 4); // Low rounds for test speed

  const user = await prisma.user.create({
    data: {
      email: overrides.email || `user-${Date.now()}@test.com`,
      name: overrides.name || 'Test User',
      role: overrides.role || 'CUSTOMER',
      passwordHash,
    },
  });

  return { user, password };
}

export async function createTestUserWithWallet(overrides: Parameters<typeof createTestUser>[0] = {}, balance = 5000) {
  const { user, password } = await createTestUser({ role: 'CUSTOMER', ...overrides });

  const wallet = await prisma.wallet.create({
    data: { userId: user.id, balance },
  });

  return { user, password, wallet };
}

export function generateToken(userId: string, role: string) {
  return jwt.sign({ userId, role }, JWT_SECRET, { expiresIn: '15m' });
}

export function generateRefreshToken(userId: string) {
  return jwt.sign({ userId }, JWT_REFRESH_SECRET, { expiresIn: '7d' });
}

export async function createTestVenue(ownerId: string) {
  return prisma.venue.create({
    data: {
      name: 'Test Venue',
      city: 'São Paulo',
      state: 'SP',
      ownerId,
      songPricing: {
        create: { basePrice: 200, skipQueuePrice: 500 },
      },
      commissionConfig: {
        create: {
          affiliateRate: 0.20,
          barOwnerRate: 0.50,
          platformRate: 0.30,
        },
      },
    },
    include: { songPricing: true, commissionConfig: true },
  });
}

export async function createTestMachine(venueId: string) {
  return prisma.machine.create({
    data: {
      name: 'Test Machine',
      venueId,
      deviceType: 'ANDROID_TV',
      apiKey: `test-key-${Date.now()}`,
      isActive: true,
      status: 'ONLINE',
    },
  });
}

export async function createTestSong() {
  const artist = await prisma.artist.create({
    data: { name: 'Test Artist' },
  });

  const song = await prisma.song.create({
    data: {
      title: 'Test Song',
      duration: 240,
      fileUrl: 'https://example.com/song.mp3',
      fileSize: 5000000,
      artistId: artist.id,
      isActive: true,
    },
  });

  return { song, artist };
}
