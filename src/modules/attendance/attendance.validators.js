import { z } from 'zod';

const objectId = z.string().regex(/^[0-9a-f]{24}$/i, 'Must be a valid ID');
const attendanceStatus = z.enum(['present', 'absent', 'late', 'excused']);

export const createAttendanceSessionSchema = z.object({
  classSectionId: objectId,
  date: z.string().date(),
  records: z.array(z.object({
    studentId: objectId,
    status: attendanceStatus,
    remarks: z.string().trim().max(300).optional().default(''),
  }).strict()).min(1).max(1000),
}).strict();

export const correctAttendanceSchema = z.object({
  status: attendanceStatus,
  reason: z.string().trim().min(5).max(500),
  remarks: z.string().trim().max(300).optional(),
}).strict();

export const attendanceListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  classSectionId: objectId.optional(),
  from: z.string().date().optional(),
  to: z.string().date().optional(),
}).strict().refine((value) => !value.from || !value.to || value.from <= value.to, {
  path: ['to'],
  message: 'End date must be on or after start date',
});
