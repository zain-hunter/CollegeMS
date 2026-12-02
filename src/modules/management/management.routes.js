import { Router } from 'express';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import * as controller from './management.controller.js';

export const managementRoutes = Router();

/**
 * @openapi
 * /management/overview:
 *   get:
 *     summary: Get institution-wide aggregate metrics
 *     description: Returns counts, academic metrics, attendance rates, examination percentages, admissions, leave counts, and finance totals grouped by currency. HODs must use the department-scoped report.
 *     tags: [Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: academicYear
 *         schema: { type: string, pattern: '^\d{4}-\d{4}$' }
 *     responses:
 *       200: { description: Institution-wide aggregate metrics with no student-level records }
 *       403: { description: Role denied }
 * /management/department-performance:
 *   get:
 *     summary: Get department metrics; HODs are restricted to their own department
 *     description: Finance values are grouped by currency; attendance rate treats present and late records as attended and excludes excused records from the denominator.
 *     tags: [Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: departmentId
 *         schema: { type: string }
 *         description: Required for principals and administrators; ignored for HODs.
 *       - in: query
 *         name: academicYear
 *         schema: { type: string, pattern: '^\d{4}-\d{4}$' }
 *     responses:
 *       200: { description: Aggregate department metrics }
 *       403: { description: Role or department scope denied }
 *       422: { description: departmentId is required for this report }
 */
managementRoutes.get(
  '/overview',
  authenticate,
  authorizeRoles('admin', 'principal', 'vice_principal'),
  controller.getOverview,
);
managementRoutes.get(
  '/department-performance',
  authenticate,
  authorizeRoles('admin', 'principal', 'vice_principal', 'hod'),
  controller.getDepartmentPerformance,
);
