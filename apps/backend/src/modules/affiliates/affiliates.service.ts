import crypto from 'crypto';
import bcrypt from 'bcrypt';
import prisma from '../../config/database.js';
import { AppError } from '../../utils/AppError.js';
import { getPaginationParams, buildPaginatedResponse } from '../../utils/pagination.js';

function generateUniqueCode(length: number = 8): string {
  return crypto.randomBytes(length).toString('hex').slice(0, length).toUpperCase();
}

export class AffiliatesService {
  async list(query: { venueId?: string; page?: string; perPage?: string }, userRole?: string, userId?: string) {
    const { page, perPage } = getPaginationParams(query);
    const where: any = {};

    if (query.venueId) where.venueId = query.venueId;

    // BAR_OWNER can only see affiliates for their venue
    if (userRole === 'BAR_OWNER') {
      const venue = await prisma.venue.findFirst({ where: { ownerId: userId } });
      if (venue) where.venueId = venue.id;
      else return buildPaginatedResponse([], 0, { page, perPage });
    }

    const [affiliates, total] = await Promise.all([
      prisma.affiliate.findMany({
        where,
        skip: (page - 1) * perPage,
        take: perPage,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true, phone: true } },
          venue: { select: { id: true, name: true } },
          _count: { select: { earnings: true } },
        },
      }),
      prisma.affiliate.count({ where }),
    ]);

    return buildPaginatedResponse(affiliates, total, { page, perPage });
  }

  async get(id: string) {
    const affiliate = await prisma.affiliate.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        venue: { select: { id: true, name: true } },
      },
    });
    if (!affiliate) throw new AppError(404, 'Affiliate not found');
    return affiliate;
  }

  async create(data: {
    email: string;
    name: string;
    phone?: string;
    password?: string;
    venueId: string;
    commissionRate?: number;
  }) {
    const venue = await prisma.venue.findUnique({ where: { id: data.venueId } });
    if (!venue) throw new AppError(404, 'Venue not found');

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({ where: { email: data.email } });
    if (existingUser) {
      // Check if already an affiliate
      const existingAffiliate = await prisma.affiliate.findUnique({ where: { userId: existingUser.id } });
      if (existingAffiliate) throw new AppError(409, 'User is already an affiliate');
    }

    const qrCode = generateUniqueCode(8);
    const tempPassword = data.password || crypto.randomBytes(4).toString('hex');
    const passwordHash = await bcrypt.hash(tempPassword, 12);

    return prisma.$transaction(async (tx) => {
      let user;
      if (existingUser) {
        user = existingUser;
        // Update role to AFFILIATE if needed
        if (existingUser.role !== 'AFFILIATE') {
          await tx.user.update({ where: { id: existingUser.id }, data: { role: 'AFFILIATE' } });
        }
      } else {
        user = await tx.user.create({
          data: {
            email: data.email,
            name: data.name,
            phone: data.phone,
            passwordHash,
            role: 'AFFILIATE',
          },
        });
        await tx.wallet.create({ data: { userId: user.id } });
      }

      const affiliate = await tx.affiliate.create({
        data: {
          userId: user.id,
          venueId: data.venueId,
          qrCode,
          commissionRate: data.commissionRate ?? 0.20,
        },
        include: {
          user: { select: { id: true, name: true, email: true } },
          venue: { select: { id: true, name: true } },
        },
      });

      return { ...affiliate, tempPassword: existingUser ? undefined : tempPassword };
    });
  }

  async update(id: string, data: { commissionRate?: number; isActive?: boolean }) {
    const existing = await prisma.affiliate.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, 'Affiliate not found');

    return prisma.affiliate.update({
      where: { id },
      data,
      include: {
        user: { select: { id: true, name: true, email: true } },
        venue: { select: { id: true, name: true } },
      },
    });
  }

  async getEarnings(id: string, query: { page?: string; perPage?: string }) {
    const { page, perPage } = getPaginationParams(query);

    const [earnings, total] = await Promise.all([
      prisma.affiliateEarning.findMany({
        where: { affiliateId: id },
        skip: (page - 1) * perPage,
        take: perPage,
        orderBy: { createdAt: 'desc' },
        include: {
          transaction: { select: { description: true, type: true, createdAt: true } },
        },
      }),
      prisma.affiliateEarning.count({ where: { affiliateId: id } }),
    ]);

    return buildPaginatedResponse(earnings, total, { page, perPage });
  }

  async getStats(id: string) {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [totalEarnings, todayEarnings, monthEarnings, totalSongs] = await Promise.all([
      prisma.affiliateEarning.aggregate({
        where: { affiliateId: id },
        _sum: { amount: true },
      }),
      prisma.affiliateEarning.aggregate({
        where: { affiliateId: id, createdAt: { gte: todayStart } },
        _sum: { amount: true },
      }),
      prisma.affiliateEarning.aggregate({
        where: { affiliateId: id, createdAt: { gte: monthStart } },
        _sum: { amount: true },
      }),
      prisma.affiliateEarning.count({ where: { affiliateId: id } }),
    ]);

    return {
      totalEarnings: totalEarnings._sum.amount || 0,
      todayEarnings: todayEarnings._sum.amount || 0,
      monthEarnings: monthEarnings._sum.amount || 0,
      totalSongs,
    };
  }

  async getMyAffiliate(userId: string) {
    const affiliate = await prisma.affiliate.findUnique({
      where: { userId },
      include: {
        user: { select: { id: true, name: true, email: true } },
        venue: { select: { id: true, name: true } },
      },
    });
    if (!affiliate) throw new AppError(404, 'Affiliate profile not found');
    return affiliate;
  }
}

export const affiliatesService = new AffiliatesService();
