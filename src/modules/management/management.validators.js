import { z } from 'zod';

const objectId = z.string().regex(/^[0-9a-f]{24}$/i, 'Must be a valid ID');
const academicYear = z.string().regex(/^\d{4}-\d{4}$/);

export const overviewQuerySchema = z.object({
  academicYear: academicYear.optional(),
}).strict();

export const departmentPerformanceQuerySchema = z.object({
  departmentId: objectId.optional(),
  academicYear: academicYear.optional(),
}).strict();
