import prisma from '../../config/database.js';
import { logger } from '../../utils/logger.js';

export interface CommissionSplits {
  platform: number;
  barOwner: number;
  affiliate: number;
}

export async function calculateCommissions(
  transactionId: string,
  amount: number,
  venueId: string,
  affiliateCode?: string
): Promise<CommissionSplits> {
  const config = await prisma.commissionConfig.findUnique({ where: { venueId } });

  const splits: CommissionSplits = {
    platform: config ? Math.floor(amount * config.platformRate) : amount,
    barOwner: config ? Math.floor(amount * config.barOwnerRate) : 0,
    affiliate: 0,
  };

  if (affiliateCode && config) {
    const affiliate = await prisma.affiliate.findUnique({
      where: { qrCode: affiliateCode },
    });

    if (affiliate?.isActive) {
      splits.affiliate = Math.floor(amount * config.affiliateRate);
      await prisma.affiliateEarning.create({
        data: {
          amount: splits.affiliate,
          affiliateId: affiliate.id,
          transactionId,
        },
      });
      logger.info(`Commission recorded: R$${(splits.affiliate / 100).toFixed(2)} for affiliate ${affiliate.id}`);
    }
  }

  return splits;
}
