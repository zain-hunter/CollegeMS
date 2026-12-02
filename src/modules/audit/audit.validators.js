import { z } from 'zod';

const objectId = z.string().regex(/^[0-9a-f]{24}$/i, 'Must be a valid ID');

export const auditLogListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  actorId: objectId.optional(),
  method: z.enum(['POST', 'PUT', 'PATCH', 'DELETE']).optional(),
  resource: z.string().trim().min(1).max(512).optional(),
  statusCode: z.coerce.number().int().min(100).max(599).optional(),
  outcome: z.enum(['success', 'failure']).optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
}).strict().refine(
  (query) => !query.from || !query.to || new Date(query.from) <= new Date(query.to),
  { path: ['to'], message: 'End date must be on or after start date' },
);
