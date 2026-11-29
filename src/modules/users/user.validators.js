import { z } from 'zod';
import { ROLES, USER_STATUSES } from '../../config/constants.js';

const passwordSchema = z
  .string()
  .min(12)
  .regex(/[a-z]/)
  .regex(/[A-Z]/)
  .regex(/[0-9]/)
  .regex(/[^A-Za-z0-9]/);

export const createUserSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().toLowerCase(),
  password: passwordSchema,
  role: z.enum(ROLES),
  permissions: z.array(z.string().trim().min(1)).optional().default([]),
  department: z.string().regex(/^[0-9a-fA-F]{24}$/).nullable().optional(),
  status: z.enum(USER_STATUSES).optional().default('active'),
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  role: z.enum(ROLES).optional(),
  permissions: z.array(z.string().trim().min(1)).optional(),
  department: z.string().regex(/^[0-9a-fA-F]{24}$/).nullable().optional(),
  status: z.enum(USER_STATUSES).optional(),
}).strict();
