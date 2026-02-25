import { z } from 'zod';

export const createMachineSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Name is required').max(200),
    venueId: z.string().uuid(),
    deviceType: z.enum(['ANDROID_TV', 'RASPBERRY_PI', 'CHROMECAST']),
  }),
});

export const updateMachineSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(200).optional(),
    deviceType: z.enum(['ANDROID_TV', 'RASPBERRY_PI', 'CHROMECAST']).optional(),
    ipAddress: z.string().optional(),
    appVersion: z.string().optional(),
    isActive: z.boolean().optional(),
  }),
});
