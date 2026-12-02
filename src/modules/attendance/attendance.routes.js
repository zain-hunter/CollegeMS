import { Router } from 'express';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { requireCsrf } from '../../middleware/csrf.js';
import * as controller from './attendance.controller.js';

export const attendanceRoutes = Router();

/**
 * @openapi
 * /attendance/sessions:
 *   get:
 *     summary: List attendance sessions visible to the caller
 *     tags: [Attendance]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
 *       - in: query
 *         name: classSectionId
 *         schema: { type: string }
 *       - in: query
 *         name: from
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: to
 *         schema: { type: string, format: date }
 *     responses:
 *       200: { description: Paginated sessions scoped by teacher assignment or HOD department }
 *   post:
 *     summary: Mark attendance for every active student enrolled in a class section
 *     tags: [Attendance]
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
 *             required: [classSectionId, date, records]
 *             properties:
 *               classSectionId: { type: string }
 *               date: { type: string, format: date }
 *               records:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required: [studentId, status]
 *                   properties:
 *                     studentId: { type: string }
 *                     status: { type: string, enum: [present, absent, late, excused] }
 *                     remarks: { type: string, maxLength: 300 }
 *     responses:
 *       201: { description: Attendance marked }
 *       409: { description: Attendance already exists for that class and date }
 *       422: { description: Roster mismatch or invalid attendance data }
 * /attendance/sessions/{id}:
 *   get:
 *     summary: Get a session; access is limited to assigned teachers and authorized management
 *     tags: [Attendance]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Session with attendance and correction history }
 *       403: { description: Session access denied }
 * /attendance/sessions/{id}/records/{studentId}:
 *   patch:
 *     summary: Correct a student's attendance with a required reason and immutable correction history
 *     tags: [Attendance]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *       - in: path
 *         name: studentId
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
 *               status: { type: string, enum: [present, absent, late, excused] }
 *               reason: { type: string, minLength: 5, maxLength: 500 }
 *               remarks: { type: string, maxLength: 300 }
 *     responses:
 *       200: { description: Correction recorded }
 *       403: { description: Only the assigned teacher can correct attendance }
 * /attendance/mine:
 *   get:
 *     summary: View only the authenticated student's attendance records
 *     tags: [Attendance]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
 *     responses:
 *       200: { description: Paginated records belonging to the authenticated student }
 */
attendanceRoutes.use(authenticate);
attendanceRoutes.get(
  '/sessions',
  authorizeRoles('admin', 'principal', 'vice_principal', 'hod', 'teacher'),
  controller.listSessions,
);
attendanceRoutes.post('/sessions', authorizeRoles('teacher'), requireCsrf, controller.createSession);
attendanceRoutes.get(
  '/sessions/:id',
  authorizeRoles('admin', 'principal', 'vice_principal', 'hod', 'teacher'),
  controller.getSession,
);
attendanceRoutes.patch(
  '/sessions/:id/records/:studentId',
  authorizeRoles('teacher'),
  requireCsrf,
  controller.correctRecord,
);
attendanceRoutes.get('/mine', authorizeRoles('student'), controller.listMine);
