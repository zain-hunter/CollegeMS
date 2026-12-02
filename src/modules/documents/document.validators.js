import { z } from 'zod';
import { DOCUMENT_CATEGORIES } from './document.model.js';

const objectId = z.string().regex(/^[0-9a-f]{24}$/i, 'Must be a valid ID');

export const createDocumentSchema = z.object({
  category: z.enum(DOCUMENT_CATEGORIES).optional().default('other'),
  ownerUserId: objectId.optional(),
}).strict();

export const documentListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  category: z.enum(DOCUMENT_CATEGORIES).optional(),
  ownerUserId: objectId.optional(),
}).strict();
