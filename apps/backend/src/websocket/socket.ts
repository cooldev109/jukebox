import { Server as HttpServer } from 'node:http';
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import prisma from '../config/database.js';
import { QueueService } from '../modules/queue/queue.service.js';
import type { JwtPayload } from '../middleware/auth.js';

// Map userId -> Set of socketIds for user-specific events
const userSockets = new Map<string, Set<string>>();

let ioInstance: Server | null = null;
let queueServiceInstance: QueueService | null = null;

export function getIO(): Server {
  if (!ioInstance) throw new Error('Socket.IO not initialized');
  return ioInstance;
}

export function getQueueService(): QueueService {
  if (!queueServiceInstance) throw new Error('QueueService not initialized');
  return queueServiceInstance;
}

export function emitToUser(userId: string, event: string, data: unknown) {
  const sockets = userSockets.get(userId);
  if (sockets && ioInstance) {
    sockets.forEach(socketId => ioInstance!.to(socketId).emit(event, data));
  }
}

export function setupWebSocket(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: env.CORS_ORIGIN.split(','),
      credentials: true,
    },
    pingInterval: env.WS_PING_INTERVAL,
    pingTimeout: env.WS_PING_TIMEOUT,
  });

  ioInstance = io;
  queueServiceInstance = new QueueService(io);

  // Auth middleware
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication required'));
    try {
      const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
      socket.data.userId = payload.userId;
      socket.data.role = payload.role;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    handleConnection(io, socket);
  });

  logger.info('WebSocket server initialized');
  return io;
}

function handleConnection(io: Server, socket: Socket) {
  const { userId, role } = socket.data;
  logger.debug(`Socket connected: ${socket.id} (user: ${userId}, role: ${role})`);

  // Track user sockets
  if (!userSockets.has(userId)) userSockets.set(userId, new Set());
  userSockets.get(userId)!.add(socket.id);

  // Admin joins global admin room
  if (role === 'ADMIN' || role === 'EMPLOYEE') {
    socket.join('admin');
  }

  // Machine player joins its machine room
  if (socket.handshake.auth.machineId) {
    const machineId = socket.handshake.auth.machineId;
    socket.join(`machine:${machineId}`);
    socket.data.machineId = machineId;
    logger.debug(`Machine player joined room: machine:${machineId}`);
  }

  // Client events
  socket.on('join:machine', (machineId: string) => {
    socket.join(`machine:${machineId}`);
    logger.debug(`User ${userId} joined machine:${machineId}`);
  });

  socket.on('join:venue', (venueId: string) => {
    socket.join(`venue:${venueId}`);
    logger.debug(`User ${userId} joined venue:${venueId}`);
  });

  socket.on('leave:machine', (machineId: string) => {
    socket.leave(`machine:${machineId}`);
  });

  // Player events (from Android TV)
  socket.on('player:song-started', async (data: { queueItemId: string }) => {
    try {
      await queueServiceInstance!.songStarted(data.queueItemId);
    } catch (error) {
      logger.error('Error handling song-started', error);
      socket.emit('error', { message: 'Failed to update song status' });
    }
  });

  socket.on('player:song-finished', async (data: { queueItemId: string }) => {
    try {
      await queueServiceInstance!.songFinished(data.queueItemId);
    } catch (error) {
      logger.error('Error handling song-finished', error);
      socket.emit('error', { message: 'Failed to advance queue' });
    }
  });

  socket.on('player:error', async (data: { error: string; queueItemId?: string; machineId?: string }) => {
    logger.error(`Player error: ${data.error}`, data);
    const mId = data.machineId || socket.data.machineId;
    if (mId) {
      try {
        await prisma.machineAlert.create({
          data: {
            type: 'AUDIO_FAILURE',
            message: data.error,
            machineId: mId,
          },
        });
        const machine = await prisma.machine.findUnique({ where: { id: mId } });
        if (machine) {
          io.to(`venue:${machine.venueId}`).emit('machine:alert', {
            machineId: mId,
            type: 'AUDIO_FAILURE',
            message: data.error,
          });
          io.to('admin').emit('machine:alert', {
            machineId: mId,
            type: 'AUDIO_FAILURE',
            message: data.error,
          });
        }
      } catch (err) {
        logger.error('Error creating machine alert', err);
      }
    }
  });

  socket.on('player:status', async (data: { machineId: string; currentSong?: string; queueLength: number }) => {
    try {
      await prisma.machine.update({
        where: { id: data.machineId },
        data: { lastHeartbeat: new Date(), status: 'ONLINE' },
      });

      const machine = await prisma.machine.findUnique({ where: { id: data.machineId } });
      if (machine) {
        const statusData = {
          machineId: data.machineId,
          status: 'ONLINE',
          currentSong: data.currentSong,
          queueLength: data.queueLength,
        };
        io.to(`venue:${machine.venueId}`).emit('machine:status', statusData);
        io.to('admin').emit('machine:status', statusData);
      }
    } catch (error) {
      logger.error('Error handling player status', error);
    }
  });

  socket.on('player:request-queue', async ({ machineId }: { machineId: string }) => {
    try {
      const queue = await queueServiceInstance!.getQueue(machineId);
      socket.emit('queue:updated', { queue });

      const playing = queue.find(item => item.status === 'PLAYING');
      if (playing) {
        socket.emit('player:play-next', { item: playing });
      } else if (queue.length > 0) {
        socket.emit('player:play-next', { item: queue[0] });
      }
    } catch (error) {
      logger.error('Error handling queue request', error);
    }
  });

  socket.on('disconnect', () => {
    userSockets.get(userId)?.delete(socket.id);
    if (userSockets.get(userId)?.size === 0) userSockets.delete(userId);
    logger.debug(`Socket disconnected: ${socket.id}`);
  });
}
