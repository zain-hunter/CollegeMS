import { Router } from 'express';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { requireCsrf } from '../../middleware/csrf.js';
import * as controller from './finance.controller.js';

export const financeRoutes = Router();

/**
 * @openapi
 * /fee-structures:
 *   get:
 *     summary: List fee structures, scoped to the caller's department for HODs
 *     tags: [Finance]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
 *       - in: query
 *         name: departmentId
 *         schema: { type: string }
 *     responses:
 *       200: { description: Paginated fee structures; money values use integer minor units and ISO 4217 currency codes }
 *   post:
 *     summary: Create a fee structure for a department, year, and term
 *     tags: [Finance]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: header
 *         name: X-CSRF-Token
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, code, departmentId, academicYear, term, amountMinor, currency]
 *             properties:
 *               name: { type: string, minLength: 2, maxLength: 120 }
 *               code: { type: string, minLength: 2, maxLength: 24 }
 *               departmentId: { type: string }
 *               academicYear: { type: string, pattern: '^\d{4}-\d{4}$' }
 *               term: { type: integer, minimum: 1, maximum: 4 }
 *               amountMinor: { type: integer, minimum: 1, description: "Integer minor units (for a two-decimal currency, 1250 represents 12.50)." }
 *               currency: { type: string, pattern: '^[A-Z]{3}$' }
 *     responses:
 *       201: { description: Fee structure created }
 *       403: { description: Role denied or invalid CSRF token }
 * /fee-structures/{id}:
 *   patch:
 *     summary: Activate or deactivate a fee structure
 *     tags: [Finance]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *       - in: header
 *         name: X-CSRF-Token
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status: { type: string, enum: [active, inactive] }
 *     responses:
 *       200: { description: Fee structure status changed }
 * /invoices:
 *   get:
 *     summary: List invoices; students can view only their own
 *     tags: [Finance]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
 *       - in: query
 *         name: studentId
 *         schema: { type: string }
 *       - in: query
 *         name: departmentId
 *         schema: { type: string }
 *     responses:
 *       200: { description: Paginated invoices with paid, pending, and outstanding amounts }
 *   post:
 *     summary: Issue an invoice to a student actively enrolled in the matching class section
 *     tags: [Finance]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: header
 *         name: X-CSRF-Token
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [feeStructureId, studentId, classSectionId, dueDate]
 *             properties:
 *               feeStructureId: { type: string }
 *               studentId: { type: string }
 *               classSectionId: { type: string }
 *               dueDate: { type: string, format: date }
 *     responses:
 *       201: { description: Invoice issued }
 *       409: { description: Student is not enrolled or invoice already exists }
 * /invoices/{id}:
 *   get:
 *     summary: Get an invoice visible to the authenticated user
 *     tags: [Finance]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Invoice details and payment history }
 *       404: { description: Invoice not found or not visible to the caller }
 * /invoices/{invoiceId}/payments:
 *   post:
 *     summary: Submit a manual payment claim against the student's own invoice
 *     description: This records cash, bank-transfer, or mobile-money claims for accountant review; it does not process payments or collect financial credentials.
 *     tags: [Finance]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: invoiceId
 *         required: true
 *         schema: { type: string }
 *       - in: header
 *         name: X-CSRF-Token
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [amountMinor, method]
 *             properties:
 *               amountMinor: { type: integer, minimum: 1 }
 *               method: { type: string, enum: [cash, bank_transfer, mobile_money] }
 *               reference: { type: string, maxLength: 120, description: "Required for bank transfer and mobile money; optional for cash." }
 *     responses:
 *       201: { description: Payment claim recorded as pending }
 *       409: { description: Claimed amount exceeds remaining balance }
 * /payments:
 *   get:
 *     summary: List submitted payment claims; students see their own and finance staff see all
 *     tags: [Finance]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [pending, verified, rejected] }
 *     responses:
 *       200: { description: Paginated payment claims }
 * /payments/{invoiceId}/{paymentId}/verify:
 *   patch:
 *     summary: Verify a pending payment claim and apply it to the invoice balance
 *     tags: [Finance]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: invoiceId
 *         required: true
 *         schema: { type: string }
 *       - in: path
 *         name: paymentId
 *         required: true
 *         schema: { type: string }
 *       - in: header
 *         name: X-CSRF-Token
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Payment verified; invoice balance updated once }
 *       409: { description: Payment is no longer pending }
 * /payments/{invoiceId}/{paymentId}/reject:
 *   patch:
 *     summary: Reject a pending payment claim with an audit reason
 *     tags: [Finance]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: invoiceId
 *         required: true
 *         schema: { type: string }
 *       - in: path
 *         name: paymentId
 *         required: true
 *         schema: { type: string }
 *       - in: header
 *         name: X-CSRF-Token
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [reason]
 *             properties:
 *               reason: { type: string, minLength: 5, maxLength: 500 }
 *     responses:
 *       200: { description: Payment rejected and reserved balance released }
 */
const financeReaders = authorizeRoles('admin', 'principal', 'vice_principal', 'accountant', 'hod');
const invoiceReaders = authorizeRoles(
  'admin', 'principal', 'vice_principal', 'accountant', 'hod', 'student',
);
const paymentReaders = authorizeRoles(
  'admin', 'principal', 'vice_principal', 'accountant', 'hod', 'student',
);
const financeWriters = authorizeRoles('admin', 'principal', 'vice_principal', 'accountant');

financeRoutes.get('/fee-structures', authenticate, financeReaders, controller.listFeeStructures);
financeRoutes.post('/fee-structures', authenticate, financeWriters, requireCsrf, controller.createFeeStructure);
financeRoutes.patch('/fee-structures/:id', authenticate, financeWriters, requireCsrf, controller.updateFeeStructure);
financeRoutes.get('/invoices', authenticate, invoiceReaders, controller.listInvoices);
financeRoutes.post('/invoices', authenticate, financeWriters, requireCsrf, controller.createInvoice);
financeRoutes.get('/invoices/:id', authenticate, invoiceReaders, controller.getInvoice);
financeRoutes.post(
  '/invoices/:invoiceId/payments',
  authenticate,
  authorizeRoles('student'),
  requireCsrf,
  controller.submitPayment,
);
financeRoutes.get('/payments', authenticate, paymentReaders, controller.listPayments);
financeRoutes.patch(
  '/payments/:invoiceId/:paymentId/verify',
  authenticate,
  financeWriters,
  requireCsrf,
  controller.verifyPayment,
);
financeRoutes.patch(
  '/payments/:invoiceId/:paymentId/reject',
  authenticate,
  financeWriters,
  requireCsrf,
  controller.rejectPayment,
);
