import { z } from 'zod';

const objectId = z.string().regex(/^[0-9a-f]{24}$/i, 'Must be a valid ID');
const departmentStatus = z.enum(['active', 'inactive']);
const classStatus = z.enum(['active', 'inactive', 'completed']);
const enrollmentStatus = z.enum(['active', 'withdrawn', 'completed']);

function nonEmptyUpdate(schema) {
  return schema.partial().strict().refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided',
  });
}

export const createDepartmentSchema = z.object({
  name: z.string().trim().min(2).max(120),
  code: z.string().trim().min(2).max(12).regex(/^[a-zA-Z0-9-]+$/).transform((value) => value.toUpperCase()),
  description: z.string().trim().max(500).optional().default(''),
}).strict();

export const updateDepartmentSchema = nonEmptyUpdate(z.object({
  name: z.string().trim().min(2).max(120),
  code: z.string().trim().min(2).max(12).regex(/^[a-zA-Z0-9-]+$/).transform((value) => value.toUpperCase()),
  description: z.string().trim().max(500),
  status: departmentStatus,
}));

export const createCourseSchema = z.object({
  departmentId: objectId,
  code: z.string().trim().min(2).max(20).regex(/^[a-zA-Z0-9-]+$/).transform((value) => value.toUpperCase()),
  name: z.string().trim().min(2).max(160),
  credits: z.number().int().min(1).max(30),
}).strict();

export const updateCourseSchema = nonEmptyUpdate(z.object({
  departmentId: objectId,
  code: z.string().trim().min(2).max(20).regex(/^[a-zA-Z0-9-]+$/).transform((value) => value.toUpperCase()),
  name: z.string().trim().min(2).max(160),
  credits: z.number().int().min(1).max(30),
  status: departmentStatus,
}));

export const createClassSchema = z.object({
  courseId: objectId,
  name: z.string().trim().min(1).max(80),
  academicYear: z.string().regex(/^\d{4}-\d{4}$/),
  term: z.number().int().min(1).max(4),
  capacity: z.number().int().min(1).max(1000).optional().default(100),
}).strict();

export const updateClassSchema = nonEmptyUpdate(z.object({
  courseId: objectId,
  name: z.string().trim().min(1).max(80),
  academicYear: z.string().regex(/^\d{4}-\d{4}$/),
  term: z.number().int().min(1).max(4),
  capacity: z.number().int().min(1).max(1000),
  status: classStatus,
}));

export const createEnrollmentSchema = z.object({
  studentId: objectId,
  classSectionId: objectId,
}).strict();

export const updateEnrollmentSchema = z.object({
  status: enrollmentStatus,
}).strict();

export const createTeachingAssignmentSchema = z.object({
  teacherId: objectId,
  classSectionId: objectId,
}).strict();

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  courseId: objectId.optional(),
  classSectionId: objectId.optional(),
  departmentId: objectId.optional(),
  status: z.string().optional(),
}).strict();
