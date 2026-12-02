import { Router } from 'express';
import { ROLES } from '../../config/constants.js';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { requireCsrf } from '../../middleware/csrf.js';
import * as controller from './hr.controller.js';

export const hrRoutes = Router();

/**
 * @openapi
 * /employees:
 *   get:
 *     summary: List employee profiles for HR and institutional management
 *     tags: [HR]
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
 *       200: { description: Paginated employee profiles }
 *   post:
 *     summary: Create an HR profile for an existing non-student user account
 *     tags: [HR]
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
 *             required: [userId, employeeNumber, jobTitle, startDate]
 *             properties:
 *               userId: { type: string }
 *               employeeNumber: { type: string, minLength: 2, maxLength: 32 }
 *               departmentId: { type: string }
 *               jobTitle: { type: string, minLength: 2, maxLength: 120 }
 *               startDate: { type: string, format: date }
 *     responses:
 *       201: { description: Employee profile created }
 *       409: { description: User or employee number already has a profile }
 * /employees/me:
 *   get:
 *     summary: Get the authenticated employee's own HR profile
 *     tags: [HR]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Own employee profile }
 *       404: { description: Employee profile not found }
 * /employees/{id}:
 *   get:
 *     summary: Get an employee profile for HR and institutional management
 *     tags: [HR]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Employee profile }
 *   patch:
 *     summary: Update department, job title, or employment status; inactive or terminated status disables account sign-in
 *     tags: [HR]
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
 *           schema: { type: object, minProperties: 1 }
 *     responses:
 *       200: { description: Employee profile updated }
 * /leave-requests:
 *   get:
 *     summary: List leave requests; employees see only their own
 *     tags: [HR]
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
 *         schema: { type: string, enum: [pending, approved, rejected] }
 *     responses:
 *       200: { description: Paginated leave requests }
 *   post:
 *     summary: Submit a leave request for the authenticated employee
 *     tags: [HR]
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
 *             required: [leaveType, startDate, endDate, reason]
 *             properties:
 *               leaveType: { type: string, enum: [annual, personal, unpaid, other] }
 *               startDate: { type: string, format: date }
 *               endDate: { type: string, format: date }
 *               reason: { type: string, minLength: 5, maxLength: 500 }
 *     responses:
 *       201: { description: Leave request submitted }
 *       409: { description: Request overlaps a pending or approved leave request }
 * /leave-requests/{id}:
 *   get:
 *     summary: Get an owned leave request or an HR-visible request
 *     tags: [HR]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Leave request and review history }
 *       404: { description: Leave request not found or not visible }
 * /leave-requests/{id}/review:
 *   patch:
 *     summary: Approve or reject a pending leave request with an audit reason
 *     tags: [HR]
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
 *             required: [status, reason]
 *             properties:
 *               status: { type: string, enum: [approved, rejected] }
 *               reason: { type: string, minLength: 5, maxLength: 500 }
 *     responses:
 *       200: { description: Leave request reviewed }
 *       409: { description: Leave request has already been reviewed }
 */
const employeeRoles = ROLES.filter((role) => role !== 'student');
const hrReaders = authorizeRoles('admin', 'principal', 'vice_principal', 'hr_officer');
const hrWriters = authorizeRoles('admin', 'hr_officer');
const leaveReaders = authorizeRoles(...employeeRoles);
const leaveReviewers = authorizeRoles('admin', 'principal', 'vice_principal', 'hr_officer');

hrRoutes.get('/employees', authenticate, hrReaders, controller.listEmployees);
hrRoutes.post('/employees', authenticate, hrWriters, requireCsrf, controller.createEmployee);
hrRoutes.get('/employees/me', authenticate, authorizeRoles(...employeeRoles), controller.getMyEmployee);
hrRoutes.get('/employees/:id', authenticate, hrReaders, controller.getEmployee);
hrRoutes.patch('/employees/:id', authenticate, hrWriters, requireCsrf, controller.updateEmployee);

hrRoutes.get('/leave-requests', authenticate, leaveReaders, controller.listLeaveRequests);
hrRoutes.post(
  '/leave-requests',
  authenticate,
  authorizeRoles(...employeeRoles),
  requireCsrf,
  controller.createLeaveRequest,
);
hrRoutes.get('/leave-requests/:id', authenticate, leaveReaders, controller.getLeaveRequest);
hrRoutes.patch(
  '/leave-requests/:id/review',
  authenticate,
  leaveReviewers,
  requireCsrf,
  controller.reviewLeaveRequest,
);
