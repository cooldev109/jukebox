import prisma from '../../config/database.js';
import { AppError } from '../../utils/AppError.js';
import { getPaginationParams, buildPaginatedResponse } from '../../utils/pagination.js';

export class VenuesService {
  async list(query: { page?: string; perPage?: string; search?: string }) {
    const { page, perPage } = getPaginationParams(query);
    const skip = (page - 1) * perPage;

    const where: any = { isActive: true };

    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { city: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [venues, total] = await Promise.all([
      prisma.venue.findMany({
        where,
        orderBy: { name: 'asc' },
        skip,
        take: perPage,
        include: {
          owner: {
            select: { id: true, name: true, email: true, phone: true },
          },
        },
      }),
      prisma.venue.count({ where }),
    ]);

    return buildPaginatedResponse(venues, total, { page, perPage });
  }

  async get(id: string, userId?: string, userRole?: string) {
    const venue = await prisma.venue.findUnique({
      where: { id },
      include: {
        owner: {
          select: { id: true, name: true, email: true, phone: true },
        },
        machines: true,
        songPricing: true,
        commissionConfig: true,
      },
    });

    if (!venue || !venue.isActive) throw new AppError(404, 'Venue not found');

    if (userRole === 'BAR_OWNER' && venue.ownerId !== userId) {
      throw new AppError(403, 'You do not have access to this venue');
    }

    return venue;
  }

  async create(data: {
    name: string;
    address?: string;
    city?: string;
    state?: string;
    country?: string;
    phone?: string;
    ownerId: string;
  }) {
    const venue = await prisma.venue.create({
      data: {
        name: data.name,
        address: data.address,
        city: data.city,
        state: data.state,
        country: data.country ?? 'BR',
        phone: data.phone,
        ownerId: data.ownerId,
        songPricing: {
          create: {
            basePrice: 200,
            skipQueuePrice: 500,
          },
        },
        commissionConfig: {
          create: {
            affiliateRate: 0.20,
            barOwnerRate: 0.50,
            platformRate: 0.30,
          },
        },
      },
      include: {
        owner: {
          select: { id: true, name: true, email: true, phone: true },
        },
        songPricing: true,
        commissionConfig: true,
      },
    });

    return venue;
  }

  async update(
    id: string,
    data: {
      name?: string;
      address?: string;
      city?: string;
      state?: string;
      country?: string;
      phone?: string;
    },
    userId?: string,
    userRole?: string,
  ) {
    const venue = await prisma.venue.findUnique({ where: { id } });
    if (!venue || !venue.isActive) throw new AppError(404, 'Venue not found');

    if (userRole === 'BAR_OWNER' && venue.ownerId !== userId) {
      throw new AppError(403, 'You do not have access to this venue');
    }

    const updated = await prisma.venue.update({
      where: { id },
      data,
      include: {
        owner: {
          select: { id: true, name: true, email: true, phone: true },
        },
        songPricing: true,
        commissionConfig: true,
      },
    });

    return updated;
  }

  async updatePricing(
    id: string,
    data: { basePrice: number; skipQueuePrice: number },
    userId?: string,
    userRole?: string,
  ) {
    const venue = await prisma.venue.findUnique({ where: { id } });
    if (!venue || !venue.isActive) throw new AppError(404, 'Venue not found');

    if (userRole === 'BAR_OWNER' && venue.ownerId !== userId) {
      throw new AppError(403, 'You do not have access to this venue');
    }

    const pricing = await prisma.songPricing.upsert({
      where: { venueId: id },
      update: {
        basePrice: data.basePrice,
        skipQueuePrice: data.skipQueuePrice,
      },
      create: {
        venueId: id,
        basePrice: data.basePrice,
        skipQueuePrice: data.skipQueuePrice,
      },
    });

    return pricing;
  }

  async updateCommission(
    id: string,
    data: { affiliateRate: number; barOwnerRate: number; platformRate: number },
  ) {
    const venue = await prisma.venue.findUnique({ where: { id } });
    if (!venue || !venue.isActive) throw new AppError(404, 'Venue not found');

    const commission = await prisma.commissionConfig.upsert({
      where: { venueId: id },
      update: {
        affiliateRate: data.affiliateRate,
        barOwnerRate: data.barOwnerRate,
        platformRate: data.platformRate,
      },
      create: {
        venueId: id,
        affiliateRate: data.affiliateRate,
        barOwnerRate: data.barOwnerRate,
        platformRate: data.platformRate,
      },
    });

    return commission;
  }

  async getStats(
    venueId: string,
    query: { period?: string; from?: string; to?: string },
    userId?: string,
    userRole?: string,
  ) {
    const venue = await prisma.venue.findUnique({ where: { id: venueId } });
    if (!venue || !venue.isActive) throw new AppError(404, 'Venue not found');

    if (userRole === 'BAR_OWNER' && venue.ownerId !== userId) {
      throw new AppError(403, 'You do not have access to this venue');
    }

    const commissionConfig = await prisma.commissionConfig.findUnique({
      where: { venueId },
    });

    const affiliateRate = commissionConfig?.affiliateRate ?? 0.20;
    const barOwnerRate = commissionConfig?.barOwnerRate ?? 0.50;
    const platformRate = commissionConfig?.platformRate ?? 0.30;

    let dateFrom: Date;
    let dateTo: Date;

    if (query.from && query.to) {
      dateFrom = new Date(query.from);
      dateTo = new Date(query.to);
    } else {
      const period = query.period || '30d';
      dateTo = new Date();
      dateFrom = new Date();
      const days = parseInt(period.replace('d', ''), 10) || 30;
      dateFrom.setDate(dateFrom.getDate() - days);
    }

    const machineIds = await prisma.machine.findMany({
      where: { venueId },
      select: { id: true },
    });
    const machineIdList = machineIds.map((m) => m.id);

    if (machineIdList.length === 0) {
      return {
        data: {
          totalRevenue: 0,
          totalTransactions: 0,
          platformShare: 0,
          barOwnerShare: 0,
          affiliateShare: 0,
          daily: [],
        },
      };
    }

    const summary: any[] = await prisma.$queryRaw`
      SELECT
        COALESCE(SUM(t."amount"), 0)::int AS "totalRevenue",
        COUNT(t."id")::int AS "totalTransactions"
      FROM "Transaction" t
      INNER JOIN "QueueItem" qi ON qi."userId" = t."userId"
      INNER JOIN "Machine" m ON qi."machineId" = m."id"
      WHERE m."venueId" = ${venueId}
        AND t."type" IN ('SONG_PAYMENT', 'SKIP_QUEUE')
        AND t."status" = 'COMPLETED'
        AND t."createdAt" >= ${dateFrom}
        AND t."createdAt" <= ${dateTo}
    `;

    const totalRevenue = Number(summary[0]?.totalRevenue ?? 0);
    const totalTransactions = Number(summary[0]?.totalTransactions ?? 0);

    const daily: any[] = await prisma.$queryRaw`
      SELECT
        DATE(t."createdAt") AS "date",
        COALESCE(SUM(t."amount"), 0)::int AS "revenue",
        COUNT(t."id")::int AS "transactions"
      FROM "Transaction" t
      INNER JOIN "QueueItem" qi ON qi."userId" = t."userId"
      INNER JOIN "Machine" m ON qi."machineId" = m."id"
      WHERE m."venueId" = ${venueId}
        AND t."type" IN ('SONG_PAYMENT', 'SKIP_QUEUE')
        AND t."status" = 'COMPLETED'
        AND t."createdAt" >= ${dateFrom}
        AND t."createdAt" <= ${dateTo}
      GROUP BY DATE(t."createdAt")
      ORDER BY DATE(t."createdAt") ASC
    `;

    return {
      data: {
        totalRevenue,
        totalTransactions,
        platformShare: Math.round(totalRevenue * platformRate),
        barOwnerShare: Math.round(totalRevenue * barOwnerRate),
        affiliateShare: Math.round(totalRevenue * affiliateRate),
        daily: daily.map((d) => ({
          date: d.date,
          revenue: Number(d.revenue),
          transactions: Number(d.transactions),
        })),
      },
    };
  }

  async listMachines(venueId: string, userId?: string, userRole?: string) {
    const venue = await prisma.venue.findUnique({ where: { id: venueId } });
    if (!venue || !venue.isActive) throw new AppError(404, 'Venue not found');

    if (userRole === 'BAR_OWNER' && venue.ownerId !== userId) {
      throw new AppError(403, 'You do not have access to this venue');
    }

    const machines = await prisma.machine.findMany({
      where: { venueId, isActive: true },
      orderBy: { name: 'asc' },
    });

    return machines;
  }
}

export const venuesService = new VenuesService();
