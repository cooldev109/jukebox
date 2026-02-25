import { z } from 'zod';

export const addToQueueSchema = z.object({
  body: z.object({
    songId: z.string().uuid(),
    machineId: z.string().uuid(),
    affiliateCode: z.string().optional(),
  }),
});
