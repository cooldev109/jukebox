import { z } from 'zod';

export const createAffiliateSchema = z.object({
  body: z.object({
    email: z.string().email(),
    name: z.string().min(2),
    phone: z.string().optional(),
    password: z.string().min(6).optional(),
    venueId: z.string().uuid(),
    commissionRate: z.number().min(0).max(1).optional(),
  }),
});

export const updateAffiliateSchema = z.object({
  body: z.object({
    commissionRate: z.number().min(0).max(1).optional(),
    isActive: z.boolean().optional(),
  }),
});
