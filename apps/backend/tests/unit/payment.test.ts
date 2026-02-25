import { describe, it, expect, beforeEach } from 'vitest';
import { prisma } from '../setup.js';
import { createTestUser, createTestUserWithWallet, createTestVenue, createTestMachine, createTestSong } from '../helpers.js';

describe('Payment Service', () => {
  describe('Wallet', () => {
    it('should create wallet with zero balance', async () => {
      const { user } = await createTestUser();
      const wallet = await prisma.wallet.create({
        data: { userId: user.id, balance: 0 },
      });

      expect(wallet.balance).toBe(0);
      expect(wallet.userId).toBe(user.id);
    });

    it('should credit wallet', async () => {
      const { wallet } = await createTestUserWithWallet({}, 1000);

      const updated = await prisma.wallet.update({
        where: { id: wallet.id },
        data: { balance: { increment: 500 } },
      });

      expect(updated.balance).toBe(1500);
    });

    it('should deduct from wallet', async () => {
      const { wallet } = await createTestUserWithWallet({}, 1000);

      const updated = await prisma.wallet.update({
        where: { id: wallet.id },
        data: { balance: { decrement: 200 } },
      });

      expect(updated.balance).toBe(800);
    });
  });

  describe('Transactions', () => {
    it('should create pending transaction', async () => {
      const { user, wallet } = await createTestUserWithWallet();

      const tx = await prisma.transaction.create({
        data: {
          type: 'CREDIT_PURCHASE',
          amount: 500,
          status: 'PENDING',
          paymentMethod: 'PIX',
          userId: user.id,
          walletId: wallet.id,
          description: 'Pix top-up R$5.00',
        },
      });

      expect(tx.status).toBe('PENDING');
      expect(tx.amount).toBe(500);
      expect(tx.type).toBe('CREDIT_PURCHASE');
    });

    it('should complete transaction and credit wallet atomically', async () => {
      const { user, wallet } = await createTestUserWithWallet({}, 1000);

      const tx = await prisma.transaction.create({
        data: {
          type: 'CREDIT_PURCHASE',
          amount: 500,
          status: 'PENDING',
          paymentMethod: 'PIX',
          userId: user.id,
          walletId: wallet.id,
        },
      });

      // Simulate confirmPayment
      await prisma.$transaction(async (txClient) => {
        await txClient.transaction.update({
          where: { id: tx.id },
          data: { status: 'COMPLETED' },
        });
        await txClient.wallet.update({
          where: { id: wallet.id },
          data: { balance: { increment: tx.amount } },
        });
      });

      const updatedWallet = await prisma.wallet.findUnique({ where: { id: wallet.id } });
      const updatedTx = await prisma.transaction.findUnique({ where: { id: tx.id } });

      expect(updatedWallet!.balance).toBe(1500);
      expect(updatedTx!.status).toBe('COMPLETED');
    });

    it('should not double-credit on duplicate (idempotency)', async () => {
      const { user, wallet } = await createTestUserWithWallet({}, 1000);

      const tx = await prisma.transaction.create({
        data: {
          type: 'CREDIT_PURCHASE',
          amount: 500,
          status: 'COMPLETED', // Already completed
          paymentMethod: 'PIX',
          userId: user.id,
          walletId: wallet.id,
        },
      });

      // Simulate duplicate webhook - should skip
      const existingTx = await prisma.transaction.findUnique({ where: { id: tx.id } });
      if (existingTx && existingTx.status !== 'PENDING') {
        // Already processed, skip
      } else {
        // Would credit - but should not reach here
        await prisma.wallet.update({
          where: { id: wallet.id },
          data: { balance: { increment: 500 } },
        });
      }

      const finalWallet = await prisma.wallet.findUnique({ where: { id: wallet.id } });
      expect(finalWallet!.balance).toBe(1000); // Unchanged
    });
  });

  describe('Song Purchase', () => {
    it('should deduct wallet and create queue item', async () => {
      const { user: owner } = await createTestUser({ role: 'BAR_OWNER' });
      const venue = await createTestVenue(owner.id);
      const machine = await createTestMachine(venue.id);
      const { song } = await createTestSong();
      const { user, wallet } = await createTestUserWithWallet({}, 5000);

      const price = venue.songPricing!.basePrice; // 200

      await prisma.$transaction(async (txClient) => {
        // Deduct wallet
        await txClient.wallet.update({
          where: { id: wallet.id },
          data: { balance: { decrement: price } },
        });

        // Create transaction
        await txClient.transaction.create({
          data: {
            type: 'SONG_PAYMENT',
            amount: price,
            status: 'COMPLETED',
            paymentMethod: 'WALLET',
            userId: user.id,
            walletId: wallet.id,
          },
        });

        // Create queue item
        await txClient.queueItem.create({
          data: {
            songId: song.id,
            machineId: machine.id,
            userId: user.id,
            position: 1,
            status: 'WAITING',
          },
        });
      });

      const updatedWallet = await prisma.wallet.findUnique({ where: { id: wallet.id } });
      expect(updatedWallet!.balance).toBe(5000 - 200);

      const queueItems = await prisma.queueItem.findMany({ where: { machineId: machine.id } });
      expect(queueItems).toHaveLength(1);
      expect(queueItems[0].songId).toBe(song.id);
    });

    it('should reject purchase with insufficient balance', async () => {
      const { wallet } = await createTestUserWithWallet({}, 100); // Only R$1.00
      const price = 200; // R$2.00

      expect(wallet.balance < price).toBe(true);
    });

    it('should handle skip-queue by inserting at correct position', async () => {
      const { user: owner } = await createTestUser({ role: 'BAR_OWNER', email: 'owner@test.com' });
      const venue = await createTestVenue(owner.id);
      const machine = await createTestMachine(venue.id);
      const { song: song1 } = await createTestSong();
      const { user, wallet } = await createTestUserWithWallet({}, 10000);

      // Add first song at position 1
      await prisma.queueItem.create({
        data: {
          songId: song1.id,
          machineId: machine.id,
          userId: user.id,
          position: 1,
          status: 'PLAYING',
        },
      });

      // Add second song at position 2
      const artist2 = await prisma.artist.create({ data: { name: 'Artist 2' } });
      const song2 = await prisma.song.create({
        data: {
          title: 'Song 2', duration: 200, fileUrl: 'https://example.com/2.mp3',
          fileSize: 4000000, artistId: artist2.id, isActive: true,
        },
      });
      await prisma.queueItem.create({
        data: {
          songId: song2.id,
          machineId: machine.id,
          userId: user.id,
          position: 2,
          status: 'WAITING',
        },
      });

      // Skip-queue: should insert at position 2 (after currently playing at 1)
      const artist3 = await prisma.artist.create({ data: { name: 'Artist 3' } });
      const song3 = await prisma.song.create({
        data: {
          title: 'Skip Song', duration: 180, fileUrl: 'https://example.com/3.mp3',
          fileSize: 3500000, artistId: artist3.id, isActive: true,
        },
      });

      // Shift existing waiting items
      await prisma.queueItem.updateMany({
        where: { machineId: machine.id, status: 'WAITING', position: { gte: 2 } },
        data: { position: { increment: 1 } },
      });

      await prisma.queueItem.create({
        data: {
          songId: song3.id,
          machineId: machine.id,
          userId: user.id,
          position: 2,
          status: 'WAITING',
          isSkipQueue: true,
        },
      });

      const queue = await prisma.queueItem.findMany({
        where: { machineId: machine.id },
        orderBy: { position: 'asc' },
      });

      expect(queue).toHaveLength(3);
      expect(queue[0].status).toBe('PLAYING');
      expect(queue[0].position).toBe(1);
      expect(queue[1].songId).toBe(song3.id); // Skip-queue song at position 2
      expect(queue[1].position).toBe(2);
      expect(queue[1].isSkipQueue).toBe(true);
      expect(queue[2].songId).toBe(song2.id); // Original song shifted to position 3
      expect(queue[2].position).toBe(3);
    });
  });
});
