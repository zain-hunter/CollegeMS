import { z } from 'zod';

const objectId = z.string().regex(/^[0-9a-f]{24}$/i, 'Must be a valid ID');

export const createExamSchema = z.object({
  title: z.string().trim().min(2).max(160),
  classSectionId: objectId,
  examDate: z.string().date(),
  maxMarks: z.number().positive().max(10000),
  passMarks: z.number().min(0).max(10000),
}).strict().refine((value) => value.passMarks <= value.maxMarks, {
  path: ['passMarks'],
  message: 'Pass marks cannot exceed maximum marks',
});

export const markStudentSchema = z.object({
  marks: z.number().min(0).max(10000),
  remarks: z.string().trim().max(500).optional().default(''),
  reason: z.string().trim().min(5).max(500).optional(),
}).strict();

export const examListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  classSectionId: objectId.optional(),
  status: z.enum(['draft', 'open', 'published']).optional(),
}).strict();
