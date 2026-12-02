import { z } from 'zod';
import { ROLES } from '../../config/constants.js';

const objectId = z.string().regex(/^[0-9a-f]{24}$/i, 'Must be a valid ID');
const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};

function nonEmptyUpdate(schema) {
  return schema.partial().strict().refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided',
  });
}

const paginationFields = {
  ...pagination,
};

export const paginationQuerySchema = z.object(paginationFields).strict();

export const libraryItemListQuerySchema = z.object({
  ...paginationFields,
  status: z.enum(['active', 'inactive']).optional(),
  category: z.enum(['academic', 'facilities', 'safety', 'transport', 'library', 'other']).optional(),
}).strict();

export const libraryLoanListQuerySchema = z.object({
  ...paginationFields,
  status: z.enum(['requested', 'issued', 'return_requested', 'returned', 'rejected']).optional(),
}).strict();

export const transportRouteListQuerySchema = z.object({
  ...paginationFields,
  status: z.enum(['active', 'inactive']).optional(),
}).strict();

export const transportAssignmentListQuerySchema = z.object({
  ...paginationFields,
  status: z.enum(['active', 'cancelled']).optional(),
}).strict();

export const inventoryItemListQuerySchema = z.object({
  ...paginationFields,
  status: z.enum(['active', 'inactive']).optional(),
}).strict();

export const inventoryMovementListQuerySchema = z.object({
  ...paginationFields,
  status: z.enum(['receive', 'issue']).optional(),
}).strict();

export const complaintListQuerySchema = z.object({
  ...paginationFields,
  status: z.enum(['submitted', 'under_review', 'resolved', 'rejected']).optional(),
  category: z.enum(['academic', 'facilities', 'safety', 'transport', 'library', 'other']).optional(),
}).strict();

export const eventListQuerySchema = z.object({
  ...paginationFields,
  status: z.enum(['draft', 'published', 'cancelled']).optional(),
  category: z.enum(['academic', 'cultural', 'sports', 'administrative', 'other']).optional(),
}).strict();

export const createLibraryItemSchema = z.object({
  code: z.string().trim().min(2).max(32).regex(/^[a-zA-Z0-9-]+$/).transform((value) => value.toUpperCase()),
  title: z.string().trim().min(2).max(200),
  author: z.string().trim().min(2).max(160),
  category: z.string().trim().max(80).optional().default(''),
  copies: z.number().int().min(1).max(10000),
}).strict();

export const updateLibraryItemSchema = nonEmptyUpdate(z.object({
  title: z.string().trim().min(2).max(200),
  author: z.string().trim().min(2).max(160),
  category: z.string().trim().max(80),
  status: z.enum(['active', 'inactive']),
}));

export const addLibraryCopiesSchema = z.object({
  copies: z.number().int().min(1).max(10000),
}).strict();

export const reviewLibraryLoanSchema = z.object({
  status: z.enum(['issued', 'rejected', 'returned']),
  note: z.string().trim().max(500).optional().default(''),
}).strict().refine((value) => value.status !== 'rejected' || value.note.length >= 5, {
  path: ['note'],
  message: 'A reason of at least five characters is required to reject a loan request',
});

export const createTransportRouteSchema = z.object({
  code: z.string().trim().min(2).max(24).regex(/^[a-zA-Z0-9-]+$/).transform((value) => value.toUpperCase()),
  name: z.string().trim().min(2).max(120),
  stops: z.array(z.object({
    name: z.string().trim().min(2).max(120),
    order: z.number().int().min(1),
  }).strict()).min(2).max(100),
  departureTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
  capacity: z.number().int().min(1).max(1000),
}).strict().refine((value) => {
  const orders = value.stops.map((stop) => stop.order);
  return new Set(orders).size === orders.length;
}, { path: ['stops'], message: 'Stop order values must be unique' });

export const updateTransportRouteSchema = nonEmptyUpdate(z.object({
  name: z.string().trim().min(2).max(120),
  stops: z.array(z.object({
    name: z.string().trim().min(2).max(120),
    order: z.number().int().min(1),
  }).strict()).min(2).max(100),
  departureTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
  status: z.enum(['active', 'inactive']),
})).refine((value) => {
  if (!value.stops) return true;
  const orders = value.stops.map((stop) => stop.order);
  return new Set(orders).size === orders.length;
}, { path: ['stops'], message: 'Stop order values must be unique' });

export const createInventoryItemSchema = z.object({
  sku: z.string().trim().min(2).max(32).regex(/^[a-zA-Z0-9-]+$/).transform((value) => value.toUpperCase()),
  name: z.string().trim().min(2).max(160),
  unit: z.string().trim().min(1).max(40),
  location: z.string().trim().max(120).optional().default(''),
}).strict();

export const updateInventoryItemSchema = nonEmptyUpdate(z.object({
  name: z.string().trim().min(2).max(160),
  unit: z.string().trim().min(1).max(40),
  location: z.string().trim().max(120),
  status: z.enum(['active', 'inactive']),
}));

export const createInventoryMovementSchema = z.object({
  direction: z.enum(['receive', 'issue']),
  quantity: z.number().int().min(1).max(1000000),
  reason: z.string().trim().min(5).max(500),
  issuedToUserId: objectId.optional(),
}).strict().refine((value) => value.direction === 'issue' || !value.issuedToUserId, {
  path: ['issuedToUserId'],
  message: 'A recipient can only be set for an issue movement',
});

export const createComplaintSchema = z.object({
  category: z.enum(['academic', 'facilities', 'safety', 'transport', 'library', 'other']),
  subject: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(4000),
}).strict();

export const reviewComplaintSchema = z.object({
  status: z.enum(['under_review', 'resolved', 'rejected']),
  note: z.string().trim().min(3).max(500),
}).strict();

export const createEventSchema = z.object({
  title: z.string().trim().min(3).max(160),
  category: z.enum(['academic', 'cultural', 'sports', 'administrative', 'other']),
  description: z.string().trim().min(10).max(4000),
  location: z.string().trim().min(2).max(200),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  capacity: z.number().int().min(1).max(100000),
  audienceRoles: z.array(z.enum(ROLES)).max(ROLES.length).optional().default([]),
}).strict().refine((value) => new Date(value.endsAt) > new Date(value.startsAt), {
  path: ['endsAt'],
  message: 'Event end time must be after its start time',
});

export const updateEventSchema = z.object({
  status: z.enum(['published', 'cancelled']),
}).strict();

export const createAnnouncementSchema = z.object({
  title: z.string().trim().min(3).max(160),
  body: z.string().trim().min(5).max(8000),
  audienceRoles: z.array(z.enum(ROLES)).max(ROLES.length).optional().default([]),
  departmentId: objectId.optional(),
}).strict();

export const listAnnouncementsQuerySchema = z.object({
  ...pagination,
  mine: z.enum(['true', 'false']).optional(),
}).strict();
