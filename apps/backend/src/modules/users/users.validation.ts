import { z } from 'zod';

export const createStaffSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(6),
    name: z.string().min(1).max(100),
    phone: z.string().optional(),
    role: z.enum(['EMPLOYEE', 'BAR_OWNER']),
  }),
});

export const updateUserSchema = z.object({
  body: z.object({
    role: z.enum(['ADMIN', 'EMPLOYEE', 'BAR_OWNER', 'CUSTOMER', 'AFFILIATE']).optional(),
    isActive: z.boolean().optional(),
    name: z.string().min(1).max(100).optional(),
  }),
});
