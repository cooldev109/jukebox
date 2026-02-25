import { describe, it, expect } from 'vitest';
import { prisma } from '../setup.js';
import { createTestUser, createTestVenue, createTestMachine, createTestSong } from '../helpers.js';

describe('Queue Service', () => {
  it('should add song to end of queue', async () => {
    const { user: owner } = await createTestUser({ role: 'BAR_OWNER' });
    const venue = await createTestVenue(owner.id);
    const machine = await createTestMachine(venue.id);
    const { song } = await createTestSong();
    const { user: customer } = await createTestUser({ role: 'CUSTOMER', email: 'c1@test.com' });

    // Add first song
    await prisma.queueItem.create({
      data: {
        songId: song.id, machineId: machine.id, userId: customer.id,
        position: 1, status: 'WAITING',
      },
    });

    // Add second song at end
    const artist2 = await prisma.artist.create({ data: { name: 'A2' } });
    const song2 = await prisma.song.create({
      data: {
        title: 'Song 2', duration: 200, fileUrl: 'https://example.com/2.mp3',
        fileSize: 4000000, artistId: artist2.id, isActive: true,
      },
    });

    const lastItem = await prisma.queueItem.findFirst({
      where: { machineId: machine.id, status: { in: ['WAITING', 'PLAYING'] } },
      orderBy: { position: 'desc' },
    });

    const nextPosition = (lastItem?.position ?? 0) + 1;

    await prisma.queueItem.create({
      data: {
        songId: song2.id, machineId: machine.id, userId: customer.id,
        position: nextPosition, status: 'WAITING',
      },
    });

    const queue = await prisma.queueItem.findMany({
      where: { machineId: machine.id },
      orderBy: { position: 'asc' },
    });

    expect(queue).toHaveLength(2);
    expect(queue[0].position).toBe(1);
    expect(queue[1].position).toBe(2);
  });

  it('should return correct queue order', async () => {
    const { user: owner } = await createTestUser({ role: 'BAR_OWNER' });
    const venue = await createTestVenue(owner.id);
    const machine = await createTestMachine(venue.id);
    const { user: customer } = await createTestUser({ role: 'CUSTOMER', email: 'c2@test.com' });

    // Create 3 songs
    const songs = [];
    for (let i = 0; i < 3; i++) {
      const artist = await prisma.artist.create({ data: { name: `Artist ${i}` } });
      const song = await prisma.song.create({
        data: {
          title: `Song ${i}`, duration: 200, fileUrl: `https://example.com/${i}.mp3`,
          fileSize: 4000000, artistId: artist.id, isActive: true,
        },
      });
      songs.push(song);
    }

    // Add in order
    for (let i = 0; i < songs.length; i++) {
      await prisma.queueItem.create({
        data: {
          songId: songs[i].id, machineId: machine.id, userId: customer.id,
          position: i + 1, status: i === 0 ? 'PLAYING' : 'WAITING',
        },
      });
    }

    const queue = await prisma.queueItem.findMany({
      where: { machineId: machine.id, status: { in: ['WAITING', 'PLAYING'] } },
      orderBy: { position: 'asc' },
      include: { song: true },
    });

    expect(queue).toHaveLength(3);
    expect(queue[0].status).toBe('PLAYING');
    expect(queue[0].song.title).toBe('Song 0');
    expect(queue[1].status).toBe('WAITING');
    expect(queue[2].status).toBe('WAITING');
  });
});
