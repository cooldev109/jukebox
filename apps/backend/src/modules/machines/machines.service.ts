import crypto from 'crypto';
import prisma from '../../config/database.js';
import { AppError } from '../../utils/AppError.js';
import { getPaginationParams, buildPaginatedResponse } from '../../utils/pagination.js';
import { MACHINE_OFFLINE_THRESHOLD_MS } from '@jukebox/shared';

export class MachinesService {
  async list(query: {
    status?: string;
    venueId?: string;
    page?: string;
    perPage?: string;
  }) {
    const { page, perPage } = getPaginationParams(query);
    const skip = (page - 1) * perPage;

    const where: any = {};

    if (query.status) {
      where.status = query.status;
    }

    if (query.venueId) {
      where.venueId = query.venueId;
    }

    const [machines, total] = await Promise.all([
      prisma.machine.findMany({
        where,
        skip,
        take: perPage,
        orderBy: { createdAt: 'desc' },
        include: { venue: true },
      }),
      prisma.machine.count({ where }),
    ]);

    return buildPaginatedResponse(machines, total, { page, perPage });
  }

  async get(id: string) {
    const machine = await prisma.machine.findUnique({
      where: { id },
      include: { venue: true },
    });

    if (!machine) throw new AppError(404, 'Machine not found');

    return machine;
  }

  async getPublicInfo(id: string) {
    const machine = await prisma.machine.findUnique({
      where: { id },
      include: {
        venue: {
          include: { songPricing: true },
        },
      },
    });

    if (!machine || !machine.isActive) throw new AppError(404, 'Machine not found');

    return {
      id: machine.id,
      name: machine.name,
      status: machine.status,
      venue: {
        id: machine.venue.id,
        name: machine.venue.name,
        city: machine.venue.city,
        state: machine.venue.state,
        songPricing: machine.venue.songPricing ? {
          basePrice: machine.venue.songPricing.basePrice,
          skipQueuePrice: machine.venue.songPricing.skipQueuePrice,
        } : null,
      },
    };
  }

  async create(data: {
    name: string;
    venueId: string;
    deviceType: 'ANDROID_TV' | 'RASPBERRY_PI' | 'CHROMECAST';
  }) {
    const venue = await prisma.venue.findUnique({ where: { id: data.venueId } });
    if (!venue) throw new AppError(404, 'Venue not found');

    const apiKey = crypto.randomUUID();

    const machine = await prisma.machine.create({
      data: {
        name: data.name,
        venueId: data.venueId,
        deviceType: data.deviceType,
        apiKey,
      },
      include: { venue: true },
    });

    return machine;
  }

  async update(id: string, data: {
    name?: string;
    deviceType?: 'ANDROID_TV' | 'RASPBERRY_PI' | 'CHROMECAST';
    ipAddress?: string;
    appVersion?: string;
    isActive?: boolean;
  }) {
    const existing = await prisma.machine.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, 'Machine not found');

    const machine = await prisma.machine.update({
      where: { id },
      data,
      include: { venue: true },
    });

    return machine;
  }

  async heartbeat(machineId: string) {
    const machine = await prisma.machine.findUnique({ where: { id: machineId } });
    if (!machine) throw new AppError(404, 'Machine not found');

    const updated = await prisma.machine.update({
      where: { id: machineId },
      data: {
        lastHeartbeat: new Date(),
        status: 'ONLINE',
      },
    });

    return updated;
  }

  async getAlerts(machineId: string, query: {
    isResolved?: string;
    page?: string;
    perPage?: string;
  }) {
    const { page, perPage } = getPaginationParams(query);
    const skip = (page - 1) * perPage;

    const where: any = { machineId };

    if (query.isResolved !== undefined) {
      where.isResolved = query.isResolved === 'true';
    }

    const [alerts, total] = await Promise.all([
      prisma.machineAlert.findMany({
        where,
        skip,
        take: perPage,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.machineAlert.count({ where }),
    ]);

    return buildPaginatedResponse(alerts, total, { page, perPage });
  }

  async resolveAlert(alertId: string) {
    const alert = await prisma.machineAlert.findUnique({ where: { id: alertId } });
    if (!alert) throw new AppError(404, 'Alert not found');

    const updated = await prisma.machineAlert.update({
      where: { id: alertId },
      data: {
        isResolved: true,
        resolvedAt: new Date(),
      },
    });

    return updated;
  }

  async checkOfflineMachines() {
    const threshold = new Date(Date.now() - MACHINE_OFFLINE_THRESHOLD_MS);

    const offlineMachines = await prisma.machine.findMany({
      where: {
        status: 'ONLINE',
        lastHeartbeat: { lt: threshold },
      },
    });

    for (const machine of offlineMachines) {
      await prisma.machine.update({
        where: { id: machine.id },
        data: { status: 'OFFLINE' },
      });

      await prisma.machineAlert.create({
        data: {
          type: 'OFFLINE',
          message: `Machine "${machine.name}" went offline (no heartbeat since ${machine.lastHeartbeat?.toISOString()})`,
          machineId: machine.id,
        },
      });
    }

    return offlineMachines;
  }
}

export const machinesService = new MachinesService();
