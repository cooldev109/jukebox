# Prompt 05 — Real-Time WebSocket & Queue Engine

## Context
The backend API and payment system are built (prompts 03-04). Now implement the real-time layer using Socket.IO: the song queue engine that powers live updates across all clients (customer PWA, admin dashboard, Android TV player).

## Prerequisites
- Prompt 03 completed (core API, auth middleware)
- Prompt 04 completed (payment, song purchase creates queue items)

## Task
Implement Socket.IO server with authenticated connections, room-based event broadcasting, and the complete queue management engine.

## Architecture Overview

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│ Customer PWA │     │   Admin     │     │ Android TV  │
│ (Socket.IO)  │     │ Dashboard   │     │   Player    │
└──────┬───────┘     └──────┬──────┘     └──────┬──────┘
       │                    │                    │
       └────────────────────┼────────────────────┘
                            │
                    ┌───────▼────────┐
                    │  Socket.IO     │
                    │  Server        │
                    │                │
                    │  Rooms:        │
                    │  - machine:{id}│  ← All clients watching this machine
                    │  - venue:{id}  │  ← Admin/owner monitoring venue
                    │  - admin       │  ← Global admin room
                    └───────┬────────┘
                            │
                    ┌───────▼────────┐
                    │  Queue Engine  │
                    │  (in-memory +  │
                    │   PostgreSQL)  │
                    └────────────────┘
```

## Socket.IO Server Setup

### Connection & Authentication
```typescript
// websocket/socket.ts
import { Server } from 'socket.io';
import { verifyToken } from '../middleware/auth';

export function setupWebSocket(httpServer: HttpServer) {
  const io = new Server(httpServer, {
    cors: { origin: process.env.CORS_ORIGIN, credentials: true },
    pingInterval: 25000,
    pingTimeout: 5000,
  });

  // Auth middleware — validate JWT on connection
  io.use(async (socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication required'));
    try {
      const payload = verifyToken(token);
      socket.data.userId = payload.userId;
      socket.data.role = payload.role;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    // Auto-join rooms based on role and context
    handleConnection(io, socket);
  });

  return io;
}
```

### Room Management
```typescript
function handleConnection(io: Server, socket: Socket) {
  const { userId, role } = socket.data;

  // Admin joins global admin room
  if (role === 'ADMIN') {
    socket.join('admin');
  }

  // Machine player joins its machine room
  // (Android TV connects with machineId in handshake)
  if (socket.handshake.auth.machineId) {
    const machineId = socket.handshake.auth.machineId;
    socket.join(`machine:${machineId}`);
    socket.data.machineId = machineId;
  }

  // Client events
  socket.on('join:machine', (machineId: string) => {
    // Customer or bar owner watching a specific machine's queue
    socket.join(`machine:${machineId}`);
  });

  socket.on('join:venue', (venueId: string) => {
    // Bar owner or admin monitoring a venue
    socket.join(`venue:${venueId}`);
  });

  socket.on('leave:machine', (machineId: string) => {
    socket.leave(`machine:${machineId}`);
  });

  // Player events (from Android TV)
  socket.on('player:song-started', (data) => handleSongStarted(io, socket, data));
  socket.on('player:song-finished', (data) => handleSongFinished(io, socket, data));
  socket.on('player:error', (data) => handlePlayerError(io, socket, data));
  socket.on('player:status', (data) => handlePlayerStatus(io, socket, data));

  socket.on('disconnect', () => {
    // Cleanup if needed
  });
}
```

## WebSocket Events Reference

### Server → Client Events (emitted by server)

| Event | Room | Data | Description |
|-------|------|------|-------------|
| `queue:updated` | `machine:{id}` | `{ queue: QueueItem[] }` | Full queue state after any change |
| `queue:song-added` | `machine:{id}` | `{ item: QueueItem }` | New song added to queue |
| `queue:song-playing` | `machine:{id}` | `{ item: QueueItem }` | Song started playing |
| `queue:song-finished` | `machine:{id}` | `{ item: QueueItem }` | Song finished playing |
| `queue:song-skipped` | `machine:{id}` | `{ item: QueueItem }` | Song was skip-queued |
| `wallet:updated` | user-specific | `{ balance: number }` | Wallet balance changed |
| `payment:confirmed` | user-specific | `{ transactionId, amount }` | Payment confirmed |
| `payment:failed` | user-specific | `{ transactionId, reason }` | Payment failed |
| `machine:status` | `venue:{id}`, `admin` | `{ machineId, status }` | Machine status changed |
| `machine:alert` | `venue:{id}`, `admin` | `{ alert: MachineAlert }` | New machine alert |

### Client → Server Events (emitted by client)

| Event | From | Data | Description |
|-------|------|------|-------------|
| `join:machine` | Customer/Admin | `machineId` | Subscribe to machine queue |
| `join:venue` | Bar Owner/Admin | `venueId` | Subscribe to venue updates |
| `leave:machine` | Any | `machineId` | Unsubscribe from machine |
| `player:song-started` | Android TV | `{ queueItemId }` | Player started a song |
| `player:song-finished` | Android TV | `{ queueItemId }` | Player finished a song |
| `player:error` | Android TV | `{ error, queueItemId? }` | Player encountered error |
| `player:status` | Android TV | `{ status, currentSong? }` | Player status update |
| `player:request-queue` | Android TV | `{ machineId }` | Player requests current queue |

## Queue Engine

### Queue Service (`modules/queue/queue.service.ts`)

```typescript
export class QueueService {
  constructor(private io: Server) {}

  // Add song to queue (called after successful payment in prompt 04)
  async addToQueue(machineId: string, songId: string, userId: string, isSkipQueue: boolean = false): Promise<QueueItem> {
    let queueItem: QueueItem;

    if (isSkipQueue) {
      // Insert after currently playing song, shift others
      queueItem = await this.insertSkipQueue(machineId, songId, userId);
    } else {
      // Add to end of queue
      queueItem = await this.appendToQueue(machineId, songId, userId);
    }

    // Broadcast to all clients watching this machine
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

  // Get current queue for a machine
  async getQueue(machineId: string): Promise<QueueItem[]> {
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

  // Player reports song started
  async songStarted(queueItemId: string): Promise<void> {
    const item = await prisma.queueItem.update({
      where: { id: queueItemId },
      data: { status: 'PLAYING', playedAt: new Date() },
      include: { song: { include: { artist: true } }, machine: true },
    });

    this.io.to(`machine:${item.machineId}`).emit('queue:song-playing', { item });
  }

  // Player reports song finished → advance queue
  async songFinished(queueItemId: string): Promise<void> {
    const item = await prisma.queueItem.update({
      where: { id: queueItemId },
      data: { status: 'PLAYED' },
      include: { machine: true },
    });

    this.io.to(`machine:${item.machineId}`).emit('queue:song-finished', { item });

    // Get next song in queue
    const nextItem = await prisma.queueItem.findFirst({
      where: { machineId: item.machineId, status: 'WAITING' },
      orderBy: { position: 'asc' },
      include: { song: { include: { artist: true } } },
    });

    if (nextItem) {
      // Tell player to play next song
      this.io.to(`machine:${item.machineId}`).emit('player:play-next', { item: nextItem });
    } else {
      // Queue empty — player should play from offline cache or idle
      this.io.to(`machine:${item.machineId}`).emit('player:queue-empty', {});
    }

    // Broadcast updated queue
    const fullQueue = await this.getQueue(item.machineId);
    this.io.to(`machine:${item.machineId}`).emit('queue:updated', { queue: fullQueue });
  }

  // Skip queue insertion logic
  private async insertSkipQueue(machineId: string, songId: string, userId: string): Promise<QueueItem> {
    return prisma.$transaction(async (tx) => {
      // Find the currently playing item
      const playing = await tx.queueItem.findFirst({
        where: { machineId, status: 'PLAYING' },
      });

      const insertPosition = playing ? playing.position + 1 : 1;

      // Shift all waiting items down by 1
      await tx.queueItem.updateMany({
        where: {
          machineId,
          status: 'WAITING',
          position: { gte: insertPosition },
        },
        data: { position: { increment: 1 } },
      });

      // Insert the skip-queue item
      return tx.queueItem.create({
        data: {
          songId,
          machineId,
          userId,
          position: insertPosition,
          status: 'WAITING',
          isSkipQueue: true,
        },
        include: { song: { include: { artist: true } }, user: { select: { id: true, name: true } } },
      });
    });
  }

  private async appendToQueue(machineId: string, songId: string, userId: string): Promise<QueueItem> {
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
      include: { song: { include: { artist: true } }, user: { select: { id: true, name: true } } },
    });
  }
}
```

### Queue REST Endpoints (`/api/queue/`)

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/:machineId` | Authenticated | Get current queue for machine |
| POST | `/add` | CUSTOMER | Add song to queue (with payment) |
| POST | `/skip` | CUSTOMER | Skip-queue a song (premium payment) |
| DELETE | `/:itemId` | ADMIN, BAR_OWNER | Remove item from queue |
| POST | `/:machineId/clear` | ADMIN, BAR_OWNER | Clear entire queue |

## Sending Events to Specific Users

For user-specific events (wallet updates, payment confirmations), maintain a userId → socketId map:

```typescript
const userSockets = new Map<string, Set<string>>();

io.on('connection', (socket) => {
  const userId = socket.data.userId;
  if (!userSockets.has(userId)) userSockets.set(userId, new Set());
  userSockets.get(userId).add(socket.id);

  socket.on('disconnect', () => {
    userSockets.get(userId)?.delete(socket.id);
    if (userSockets.get(userId)?.size === 0) userSockets.delete(userId);
  });
});

// Helper to emit to a specific user (across all their connections)
function emitToUser(userId: string, event: string, data: unknown) {
  const sockets = userSockets.get(userId);
  if (sockets) {
    sockets.forEach(socketId => io.to(socketId).emit(event, data));
  }
}
```

## Machine Heartbeat via WebSocket

Instead of HTTP polling, the Android TV player maintains a persistent WebSocket connection:

```typescript
socket.on('player:status', async (data: { machineId: string, currentSong?: string, queueLength: number }) => {
  await prisma.machine.update({
    where: { id: data.machineId },
    data: { lastHeartbeat: new Date(), status: 'ONLINE' },
  });

  // Broadcast to admin/venue rooms
  const machine = await prisma.machine.findUnique({ where: { id: data.machineId }, include: { venue: true } });
  io.to(`venue:${machine.venueId}`).emit('machine:status', {
    machineId: data.machineId,
    status: 'ONLINE',
    currentSong: data.currentSong,
    queueLength: data.queueLength,
  });
  io.to('admin').emit('machine:status', { /* same */ });
});
```

## Offline Queue Recovery

When a machine reconnects after being offline:

```typescript
socket.on('player:request-queue', async ({ machineId }) => {
  // Send the full pending queue to the reconnected player
  const queue = await queueService.getQueue(machineId);
  socket.emit('queue:updated', { queue });

  // If there's a song that was PLAYING when it went offline, resume it
  const playing = queue.find(item => item.status === 'PLAYING');
  if (playing) {
    socket.emit('player:play-next', { item: playing });
  } else if (queue.length > 0) {
    socket.emit('player:play-next', { item: queue[0] });
  }
});
```

## Acceptance Criteria
- [ ] Socket.IO server starts alongside Express on the same HTTP server
- [ ] Connections require valid JWT (unauthenticated connections rejected)
- [ ] Customers can join a machine room and receive real-time queue updates
- [ ] Adding a song to the queue broadcasts to all connected clients
- [ ] Player receives `player:play-next` event when a song finishes and next is queued
- [ ] Skip-queue correctly repositions items and broadcasts update
- [ ] Wallet balance updates push to the specific user in real-time
- [ ] Machine status changes broadcast to venue and admin rooms
- [ ] Queue recovery works when player reconnects after disconnect
- [ ] Empty queue triggers `player:queue-empty` for offline/idle playback

## Do NOT
- Do not implement the actual audio/video playback logic (that's prompt 09 — Android TV)
- Do not implement paid silence, voice messages, or reactions (post-MVP)
- Do not persist WebSocket state to Redis yet (single-server MVP; add Redis adapter for horizontal scaling later)
- Do not implement chat or messaging features
