import { z } from 'zod';

export const topupSchema = z.object({
  body: z.object({
    amount: z.number().int().min(100).max(50000), // R$1.00 to R$500.00
  }),
});

export const purchaseSongSchema = z.object({
  body: z.object({
    songId: z.string().uuid(),
    machineId: z.string().uuid(),
    affiliateCode: z.string().optional(),
  }),
});
