import { z } from 'zod';

const objectId = z.string().regex(/^[0-9a-f]{24}$/i, 'Must be a valid ID');
const academicYear = z.string().regex(/^\d{4}-\d{4}$/);
const currency = z.string().regex(/^[A-Z]{3}$/, 'Use a three-letter uppercase currency code');

export const createFeeStructureSchema = z.object({
  name: z.string().trim().min(2).max(120),
  code: z.string().trim().min(2).max(24).regex(/^[a-zA-Z0-9-]+$/).transform((value) => value.toUpperCase()),
  description: z.string().trim().max(500).optional().default(''),
  departmentId: objectId,
  academicYear,
  term: z.number().int().min(1).max(4),
  amountMinor: z.number().int().min(1).max(1000000000000),
  currency,
}).strict();

export const updateFeeStructureSchema = z.object({
  status: z.enum(['active', 'inactive']),
}).strict();

export const createInvoiceSchema = z.object({
  feeStructureId: objectId,
  studentId: objectId,
  classSectionId: objectId,
  dueDate: z.string().date(),
}).strict();

export const submitPaymentSchema = z.object({
  amountMinor: z.number().int().min(1).max(1000000000000),
  method: z.enum(['cash', 'bank_transfer', 'mobile_money']),
  reference: z.string().trim().max(120).optional().default(''),
}).strict().refine((value) => value.method === 'cash' || value.reference.length > 0, {
  path: ['reference'],
  message: 'A reference is required for electronic payment methods',
});

export const rejectPaymentSchema = z.object({
  reason: z.string().trim().min(5).max(500),
}).strict();

const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};

export const feeStructureListQuerySchema = z.object({
  ...pagination,
  departmentId: objectId.optional(),
  status: z.enum(['active', 'inactive']).optional(),
}).strict();

export const invoiceListQuerySchema = z.object({
  ...pagination,
  departmentId: objectId.optional(),
  feeStructureId: objectId.optional(),
  classSectionId: objectId.optional(),
  studentId: objectId.optional(),
}).strict();

export const paymentListQuerySchema = z.object({
  ...pagination,
  departmentId: objectId.optional(),
  invoiceId: objectId.optional(),
  studentId: objectId.optional(),
  status: z.enum(['pending', 'verified', 'rejected']).optional(),
}).strict();
