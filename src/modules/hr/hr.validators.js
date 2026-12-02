import { z } from 'zod';

const objectId = z.string().regex(/^[0-9a-f]{24}$/i, 'Must be a valid ID');
const isoDate = z.string().date();
const leaveStatuses = z.enum(['pending', 'approved', 'rejected']);

export const createEmployeeProfileSchema = z.object({
  userId: objectId,
  employeeNumber: z.string().trim().min(2).max(32).regex(/^[a-zA-Z0-9-]+$/)
    .transform((value) => value.toUpperCase()),
  departmentId: objectId.optional(),
  jobTitle: z.string().trim().min(2).max(120),
  startDate: isoDate,
}).strict();

export const updateEmployeeProfileSchema = z.object({
  departmentId: objectId.optional(),
  jobTitle: z.string().trim().min(2).max(120).optional(),
  status: z.enum(['active', 'inactive', 'terminated']).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, {
  message: 'At least one field must be provided',
});

export const employeeListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  departmentId: objectId.optional(),
  status: z.enum(['active', 'inactive', 'terminated']).optional(),
}).strict();

export const createLeaveRequestSchema = z.object({
  leaveType: z.enum(['annual', 'personal', 'unpaid', 'other']),
  startDate: isoDate,
  endDate: isoDate,
  reason: z.string().trim().min(5).max(500),
}).strict().refine((value) => value.startDate <= value.endDate, {
  path: ['endDate'],
  message: 'End date must be on or after start date',
});

export const reviewLeaveRequestSchema = z.object({
  status: z.enum(['approved', 'rejected']),
  reason: z.string().trim().min(5).max(500),
}).strict();

export const leaveListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  employeeId: objectId.optional(),
  status: leaveStatuses.optional(),
}).strict();
