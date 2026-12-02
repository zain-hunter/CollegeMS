import { z } from 'zod';

const objectId = z.string().regex(/^[0-9a-f]{24}$/i, 'Must be a valid ID');

export const createApplicationSchema = z.object({
  applicantName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  phone: z.string().trim().min(7).max(30).optional().default(''),
  courseId: objectId,
  academicYear: z.string().regex(/^\d{4}-\d{4}$/),
}).strict();

export const reviewApplicationSchema = z.object({
  status: z.enum(['under_review', 'accepted', 'rejected']),
  note: z.string().trim().max(500).optional().default(''),
}).strict().refine((value) => value.status !== 'rejected' || value.note.length >= 5, {
  path: ['note'],
  message: 'A reason of at least five characters is required to reject an application',
});

export const applicationListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  courseId: objectId.optional(),
  academicYear: z.string().regex(/^\d{4}-\d{4}$/).optional(),
  status: z.enum(['submitted', 'under_review', 'accepted', 'rejected']).optional(),
}).strict();
