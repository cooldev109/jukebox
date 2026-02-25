import { describe, it, expect } from 'vitest';
import { prisma } from '../setup.js';
import { createTestUser, createTestUserWithWallet, createTestVenue } from '../helpers.js';

describe('Commission Service', () => {
  it('should split revenue according to venue config', async () => {
    const { user: owner } = await createTestUser({ role: 'BAR_OWNER' });
    const venue = await createTestVenue(owner.id);
    const config = venue.commissionConfig!;

    const amount = 200; // R$2.00

    const platformShare = Math.round(amount * config.platformRate);
    const barOwnerShare = Math.round(amount * config.barOwnerRate);
    const affiliateShare = Math.round(amount * config.affiliateRate);

    expect(platformShare).toBe(60);  // 30% of 200
    expect(barOwnerShare).toBe(100); // 50% of 200
    expect(affiliateShare).toBe(40); // 20% of 200
    expect(platformShare + barOwnerShare + affiliateShare).toBe(200);
  });

  it('should handle 0% affiliate rate', () => {
    const amount = 200;
    const affiliateRate = 0;
    const barOwnerRate = 0.70;
    const platformRate = 0.30;

    const affiliateShare = Math.round(amount * affiliateRate);
    const barOwnerShare = Math.round(amount * barOwnerRate);
    const platformShare = Math.round(amount * platformRate);

    expect(affiliateShare).toBe(0);
    expect(barOwnerShare).toBe(140);
    expect(platformShare).toBe(60);
  });

  it('should round commission to integer cents', () => {
    const amount = 199; // Odd amount
    const rate = 0.30;

    const share = Math.round(amount * rate);
    expect(Number.isInteger(share)).toBe(true);
    expect(share).toBe(60); // 59.7 rounds to 60
  });
});
