import { z } from 'zod';

export const createVenueSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(200),
    address: z.string().max(500).optional(),
    city: z.string().max(100).optional(),
    state: z.string().max(100).optional(),
    country: z.string().max(100).default('BR'),
    phone: z.string().max(30).optional(),
    ownerId: z.string().uuid(),
  }),
});

export const updateVenueSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(200).optional(),
    address: z.string().max(500).optional(),
    city: z.string().max(100).optional(),
    state: z.string().max(100).optional(),
    country: z.string().max(100).optional(),
    phone: z.string().max(30).optional(),
  }),
});

export const updatePricingSchema = z.object({
  body: z.object({
    basePrice: z.number().int().positive(),
    skipQueuePrice: z.number().int().positive(),
  }),
});

export const updateCommissionSchema = z.object({
  body: z
    .object({
      affiliateRate: z.number().min(0).max(1),
      barOwnerRate: z.number().min(0).max(1),
      platformRate: z.number().min(0).max(1),
    })
    .refine(
      (data) => {
        const sum = data.affiliateRate + data.barOwnerRate + data.platformRate;
        return Math.abs(sum - 1) < 0.0001;
      },
      {
        message: 'affiliateRate, barOwnerRate, and platformRate must sum to 1',
      },
    ),
});
