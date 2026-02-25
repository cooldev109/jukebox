import { Server } from 'socket.io';
import prisma from '../../config/database.js';
import { logger } from '../../utils/logger.js';

export class QueueService {
  constructor(private io: Server) {}

  async addToQueue(
    machineId: string,
    songId: string,
    userId: string,
    isSkipQueue: boolean = false
  ) {
    let queueItem;

    if (isSkipQueue) {
      queueItem = await this.insertSkipQueue(machineId, songId, userId);
    } else {
      queueItem = await this.appendToQueue(machineId, songId, userId);
    }

    // Broadcast updates
    const fullQueue = await this.getQueue(machineId);
    this.io.to(`machine:${machineId}`).emit('queue:updated', { queue: fullQueue });
    this.io.to(`machine:${machineId}`).emit('queue:song-added', { item: queueItem });

    // If nothing is currently playing, tell player to start
    const playing = fullQueue.find(item => item.status === 'PLAYING');
    if (!playing) {
      this.io.to(`machine:${machineId}`).emit('player:play-next', { item: queueItem });
    }

    return queueItem;
  }

  async getQueue(machineId: string) {
    return prisma.queueItem.findMany({
      where: {
        machineId,
        status: { in: ['WAITING', 'PLAYING'] },
      },
      orderBy: { position: 'asc' },
      include: {
        song: { include: { artist: true } },
        user: { select: { id: true, name: true } },
      },
    });
  }

  async songStarted(queueItemId: string) {
    const item = await prisma.queueItem.update({
      where: { id: queueItemId },
      data: { status: 'PLAYING', playedAt: new Date() },
      include: {
        song: { include: { artist: true } },
        machine: true,
        user: { select: { id: true, name: true } },
      },
    });

    this.io.to(`machine:${item.machineId}`).emit('queue:song-playing', { item });
    logger.info(`Now playing: ${item.song.title} on machine ${item.machineId}`);
  }

  async songFinished(queueItemId: string) {
    const item = await prisma.queueItem.update({
      where: { id: queueItemId },
      data: { status: 'PLAYED' },
      include: { machine: true },
    });

    this.io.to(`machine:${item.machineId}`).emit('queue:song-finished', { item });

    // Get next song
    const nextItem = await prisma.queueItem.findFirst({
      where: { machineId: item.machineId, status: 'WAITING' },
      orderBy: { position: 'asc' },
      include: {
        song: { include: { artist: true } },
        user: { select: { id: true, name: true } },
      },
    });

    if (nextItem) {
      this.io.to(`machine:${item.machineId}`).emit('player:play-next', { item: nextItem });
    } else {
      this.io.to(`machine:${item.machineId}`).emit('player:queue-empty', {});
    }

    // Broadcast updated queue
    const fullQueue = await this.getQueue(item.machineId);
    this.io.to(`machine:${item.machineId}`).emit('queue:updated', { queue: fullQueue });
  }

  async removeFromQueue(itemId: string) {
    const item = await prisma.queueItem.update({
      where: { id: itemId },
      data: { status: 'CANCELLED' },
      include: { machine: true },
    });

    const fullQueue = await this.getQueue(item.machineId);
    this.io.to(`machine:${item.machineId}`).emit('queue:updated', { queue: fullQueue });
    return item;
  }

  async clearQueue(machineId: string) {
    await prisma.queueItem.updateMany({
      where: { machineId, status: 'WAITING' },
      data: { status: 'CANCELLED' },
    });

    const fullQueue = await this.getQueue(machineId);
    this.io.to(`machine:${machineId}`).emit('queue:updated', { queue: fullQueue });
  }

  private async insertSkipQueue(machineId: string, songId: string, userId: string) {
    return prisma.$transaction(async (tx) => {
      const playing = await tx.queueItem.findFirst({
        where: { machineId, status: 'PLAYING' },
      });

      const insertPosition = playing ? playing.position + 1 : 1;

      await tx.queueItem.updateMany({
        where: {
          machineId,
          status: 'WAITING',
          position: { gte: insertPosition },
        },
        data: { position: { increment: 1 } },
      });

      return tx.queueItem.create({
        data: {
          songId,
          machineId,
          userId,
          position: insertPosition,
          status: 'WAITING',
          isSkipQueue: true,
        },
        include: {
          song: { include: { artist: true } },
          user: { select: { id: true, name: true } },
        },
      });
    });
  }

  private async appendToQueue(machineId: string, songId: string, userId: string) {
    const lastItem = await prisma.queueItem.findFirst({
      where: { machineId, status: { in: ['WAITING', 'PLAYING'] } },
      orderBy: { position: 'desc' },
    });

    return prisma.queueItem.create({
      data: {
        songId,
        machineId,
        userId,
        position: (lastItem?.position ?? 0) + 1,
        status: 'WAITING',
      },
      include: {
        song: { include: { artist: true } },
        user: { select: { id: true, name: true } },
      },
    });
  }
}
