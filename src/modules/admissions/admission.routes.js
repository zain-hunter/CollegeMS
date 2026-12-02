import { Router } from 'express';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { requireCsrf } from '../../middleware/csrf.js';
import * as controller from './admission.controller.js';

export const admissionRoutes = Router();

/**
 * @openapi
 * /admissions/applications:
 *   get:
 *     summary: List admission applications for admissions staff and management
 *     tags: [Admissions]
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
 *         schema: { type: string, enum: [submitted, under_review, accepted, rejected] }
 *     responses:
 *       200: { description: Paginated applications with review history }
 *   post:
 *     summary: Create an applicant record as an authorized staff member; public signup is not enabled
 *     tags: [Admissions]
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
 *             required: [applicantName, email, courseId, academicYear]
 *             properties:
 *               applicantName: { type: string, minLength: 2, maxLength: 120 }
 *               email: { type: string, format: email }
 *               phone: { type: string, minLength: 7, maxLength: 30 }
 *               courseId: { type: string }
 *               academicYear: { type: string, pattern: '^\d{4}-\d{4}$' }
 *     responses:
 *       201: { description: Application created in submitted state }
 *       409: { description: An application already exists for that email, course, and year }
 * /admissions/applications/{id}:
 *   get:
 *     summary: Get an admission application and its review history
 *     tags: [Admissions]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Application details }
 *       404: { description: Application not found }
 * /admissions/applications/{id}/review:
 *   patch:
 *     summary: Advance an application through review and record the reviewer
 *     tags: [Admissions]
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
 *               status: { type: string, enum: [under_review, accepted, rejected] }
 *               note: { type: string, maxLength: 500, description: Required when rejecting an application. }
 *     responses:
 *       200: { description: Status advanced and review history recorded }
 *       409: { description: Invalid or stale status transition }
 */
const applicationReaders = authorizeRoles('admin', 'principal', 'vice_principal', 'admission_officer');
const applicationWriters = authorizeRoles('admin', 'admission_officer');

admissionRoutes.get(
  '/applications',
  authenticate,
  applicationReaders,
  controller.listApplications,
);
admissionRoutes.post(
  '/applications',
  authenticate,
  applicationWriters,
  requireCsrf,
  controller.createApplication,
);
admissionRoutes.get(
  '/applications/:id',
  authenticate,
  applicationReaders,
  controller.getApplication,
);
admissionRoutes.patch(
  '/applications/:id/review',
  authenticate,
  applicationWriters,
  requireCsrf,
  controller.reviewApplication,
);
