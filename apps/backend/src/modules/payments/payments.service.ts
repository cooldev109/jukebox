import type { PrismaClient } from '@prisma/client';
import prisma from '../../config/database.js';
import { AppError } from '../../utils/AppError.js';
import { logger } from '../../utils/logger.js';

type TxClient = Omit<PrismaClient, '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'>;
import { stripeProvider } from './providers/stripe.provider.js';
import { pixProvider } from './providers/pix.provider.js';
import { calculateCommissions } from './commission.service.js';

export class PaymentService {
  // Get wallet balance
  async getBalance(userId: string) {
    const wallet = await prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) throw new AppError(404, 'Wallet not found');
    return { balance: wallet.balance };
  }

  // Get transaction history
  async getTransactions(userId: string, page: number, perPage: number) {
    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * perPage,
        take: perPage,
      }),
      prisma.transaction.count({ where: { userId } }),
    ]);

    return {
      data: transactions,
      meta: {
        total,
        page,
        perPage,
        totalPages: Math.ceil(total / perPage),
      },
    };
  }

  // Create Pix top-up
  async createPixTopup(userId: string, amount: number) {
    const wallet = await prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) throw new AppError(404, 'Wallet not found');

    // Create pending transaction
    const transaction = await prisma.transaction.create({
      data: {
        type: 'CREDIT_PURCHASE',
        amount,
        status: 'PENDING',
        paymentMethod: 'PIX',
        userId,
        walletId: wallet.id,
        description: `Pix top-up R$${(amount / 100).toFixed(2)}`,
      },
    });

    // Generate Pix QR code
    const pixResult = await pixProvider.createCharge(
      amount,
      1800, // 30 minutes
      { transactionId: transaction.id, userId }
    );

    // Store external ID for webhook matching
    await prisma.transaction.update({
      where: { id: transaction.id },
      data: { externalId: pixResult.txid },
    });

    return {
      transactionId: transaction.id,
      pixQrCode: pixResult.qrCode,
      pixQrCodeBase64: pixResult.qrCodeBase64,
      expiresAt: pixResult.expiresAt.toISOString(),
      amount,
    };
  }

  // Create card top-up via Stripe
  async createCardTopup(userId: string, amount: number) {
    const wallet = await prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) throw new AppError(404, 'Wallet not found');

    // Create pending transaction
    const transaction = await prisma.transaction.create({
      data: {
        type: 'CREDIT_PURCHASE',
        amount,
        status: 'PENDING',
        paymentMethod: 'CREDIT_CARD',
        userId,
        walletId: wallet.id,
        description: `Card top-up R$${(amount / 100).toFixed(2)}`,
      },
    });

    // Create Stripe PaymentIntent
    const paymentIntent = await stripeProvider.createPaymentIntent(amount, {
      transactionId: transaction.id,
      userId,
    });

    // Store external ID
    await prisma.transaction.update({
      where: { id: transaction.id },
      data: { externalId: paymentIntent.id },
    });

    return {
      transactionId: transaction.id,
      clientSecret: paymentIntent.client_secret,
      amount,
    };
  }

  // Handle Stripe webhook
  async handleStripeWebhook(payload: Buffer, signature: string) {
    const event = stripeProvider.verifyWebhookSignature(payload, signature);

    if (event.type === 'payment_intent.succeeded') {
      const paymentIntent = event.data.object;
      await this.confirmPayment(paymentIntent.id, paymentIntent.metadata.transactionId);
    } else if (event.type === 'payment_intent.payment_failed') {
      const paymentIntent = event.data.object;
      await this.failPayment(paymentIntent.metadata.transactionId);
    }
  }

  // Handle Pix webhook
  async handlePixWebhook(payload: { pix?: Array<{ txid: string; valor: string }> }) {
    if (!payload.pix || payload.pix.length === 0) return;

    for (const pix of payload.pix) {
      const transaction = await prisma.transaction.findFirst({
        where: { externalId: pix.txid },
      });
      if (transaction && transaction.status === 'PENDING') {
        await this.confirmPayment(pix.txid, transaction.id);
      }
    }
  }

  // Confirm payment and credit wallet
  private async confirmPayment(externalId: string, transactionId: string) {
    await prisma.$transaction(async (tx: TxClient) => {
      const transaction = await tx.transaction.findUnique({
        where: { id: transactionId },
      });

      if (!transaction || transaction.status !== 'PENDING') {
        logger.warn(`Duplicate or invalid webhook for transaction ${transactionId}`);
        return; // Idempotency: already processed
      }

      // Update transaction status
      await tx.transaction.update({
        where: { id: transactionId },
        data: { status: 'COMPLETED', externalId },
      });

      // Credit wallet
      if (transaction.walletId) {
        await tx.wallet.update({
          where: { id: transaction.walletId },
          data: { balance: { increment: transaction.amount } },
        });
      }

      logger.info(`Payment confirmed: ${transactionId}, amount: ${transaction.amount}`);
    });

    return transactionId;
  }

  // Fail payment
  private async failPayment(transactionId: string) {
    await prisma.transaction.update({
      where: { id: transactionId },
      data: { status: 'FAILED' },
    });
    logger.info(`Payment failed: ${transactionId}`);
  }

  // Purchase song (deduct from wallet, add to queue)
  async purchaseSong(
    userId: string,
    songId: string,
    machineId: string,
    isSkipQueue: boolean = false,
    affiliateCode?: string
  ) {
    return prisma.$transaction(async (tx: TxClient) => {
      // Get machine + venue pricing
      const machine = await tx.machine.findUnique({
        where: { id: machineId },
        include: {
          venue: {
            include: {
              songPricing: true,
              commissionConfig: true,
            },
          },
        },
      });

      if (!machine || !machine.isActive) throw new AppError(404, 'Machine not found or inactive');
      if (!machine.venue.songPricing) throw new AppError(400, 'Venue pricing not configured');

      const price = isSkipQueue
        ? machine.venue.songPricing.skipQueuePrice
        : machine.venue.songPricing.basePrice;

      // Get song
      const song = await tx.song.findUnique({
        where: { id: songId },
        include: { artist: true },
      });
      if (!song || !song.isActive) throw new AppError(404, 'Song not found or inactive');

      // Check wallet balance
      const wallet = await tx.wallet.findUnique({ where: { userId } });
      if (!wallet) throw new AppError(404, 'Wallet not found');
      if (wallet.balance < price) throw new AppError(402, 'Insufficient balance');

      // Deduct from wallet
      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: { decrement: price } },
      });

      // Create SONG_PAYMENT transaction
      const transaction = await tx.transaction.create({
        data: {
          type: isSkipQueue ? 'SKIP_QUEUE' : 'SONG_PAYMENT',
          amount: price,
          status: 'COMPLETED',
          paymentMethod: 'WALLET',
          userId,
          walletId: wallet.id,
          description: `${isSkipQueue ? 'Skip queue' : 'Song'}: ${song.title} - ${song.artist.name}`,
        },
      });

      // Calculate commissions
      if (machine.venue.commissionConfig) {
        await calculateCommissions(
          transaction.id,
          price,
          machine.venueId,
          affiliateCode
        );
      }

      // Determine queue position
      let position: number;
      if (isSkipQueue) {
        // Insert after currently playing song
        const playing = await tx.queueItem.findFirst({
          where: { machineId, status: 'PLAYING' },
        });
        position = playing ? playing.position + 1 : 1;

        // Shift all waiting items down
        await tx.queueItem.updateMany({
          where: {
            machineId,
            status: 'WAITING',
            position: { gte: position },
          },
          data: { position: { increment: 1 } },
        });
      } else {
        const lastItem = await tx.queueItem.findFirst({
          where: { machineId, status: { in: ['WAITING', 'PLAYING'] } },
          orderBy: { position: 'desc' },
        });
        position = (lastItem?.position ?? 0) + 1;
      }

      // Create queue item
      const queueItem = await tx.queueItem.create({
        data: {
          songId,
          machineId,
          userId,
          position,
          status: 'WAITING',
          isSkipQueue,
        },
        include: {
          song: { include: { artist: true } },
          user: { select: { id: true, name: true } },
        },
      });

      return {
        queueItem,
        newBalance: wallet.balance - price,
        transactionId: transaction.id,
      };
    });
  }
}

export const paymentService = new PaymentService();
