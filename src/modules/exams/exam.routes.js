import { Router } from 'express';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { requireCsrf } from '../../middleware/csrf.js';
import * as controller from './exam.controller.js';

export const examRoutes = Router();

/**
 * @openapi
 * /exams:
 *   get:
 *     summary: List examinations visible to the authenticated user
 *     tags: [Examinations]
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
 *     responses:
 *       200: { description: Paginated examinations; students see published exams only }
 *   post:
 *     summary: Create a draft examination
 *     tags: [Examinations]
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
 *             required: [title, classSectionId, examDate, maxMarks, passMarks]
 *             properties:
 *               title: { type: string, minLength: 2, maxLength: 160 }
 *               classSectionId: { type: string }
 *               examDate: { type: string, format: date }
 *               maxMarks: { type: number, exclusiveMinimum: 0, maximum: 10000 }
 *               passMarks: { type: number, minimum: 0 }
 *     responses:
 *       201: { description: Draft examination created }
 *       403: { description: Role denied or invalid CSRF token }
 * /exams/{id}/open:
 *   patch:
 *     summary: Open a draft exam for assigned teachers to enter marks
 *     tags: [Examinations]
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
 *     responses:
 *       200: { description: Examination opened }
 *       409: { description: Invalid examination state }
 * /exams/{id}/publish:
 *   patch:
 *     summary: Publish an exam after marks exist for every active enrollee
 *     tags: [Examinations]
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
 *     responses:
 *       200: { description: Results published and locked from further mark edits }
 *       409: { description: Marks are incomplete or examination is not open }
 * /exams/{id}/marks:
 *   get:
 *     summary: View marks for an examination (students use GET /results/mine)
 *     tags: [Examinations]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Marks, percentages, pass status, and mark correction history }
 *       403: { description: Role or assignment denied }
 * /exams/{id}/marks/{studentId}:
 *   put:
 *     summary: Record or correct marks for one enrolled student on an open exam
 *     tags: [Examinations]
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
 *             required: [marks]
 *             properties:
 *               marks: { type: number, minimum: 0 }
 *               remarks: { type: string, maxLength: 500 }
 *               reason: { type: string, minLength: 5, maxLength: 500 }
 *     responses:
 *       200: { description: Marks recorded or correction saved }
 *       403: { description: Only the assigned teacher can submit marks }
 *       409: { description: Examination is not open or marks are unchanged }
 * /results/mine:
 *   get:
 *     summary: View only the authenticated student's published results
 *     tags: [Results]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
 *     responses:
 *       200: { description: Paginated published results with computed percentage and pass status }
 */
examRoutes.use(authenticate);
examRoutes.get(
  '/',
  authorizeRoles('admin', 'principal', 'vice_principal', 'hod', 'teacher', 'student', 'exam_officer'),
  controller.listExams,
);
examRoutes.post('/', authorizeRoles('admin', 'exam_officer'), requireCsrf, controller.createExam);
examRoutes.patch(
  '/:id/open',
  authorizeRoles('admin', 'exam_officer'),
  requireCsrf,
  controller.openExam,
);
examRoutes.patch(
  '/:id/publish',
  authorizeRoles('admin', 'exam_officer'),
  requireCsrf,
  controller.publishExam,
);
examRoutes.get(
  '/:id/marks',
  authorizeRoles('admin', 'principal', 'vice_principal', 'hod', 'teacher', 'exam_officer'),
  controller.listMarks,
);
examRoutes.put(
  '/:id/marks/:studentId',
  authorizeRoles('teacher'),
  requireCsrf,
  controller.upsertMark,
);

export const resultRoutes = Router();
resultRoutes.use(authenticate);
resultRoutes.get('/mine', authorizeRoles('student'), controller.listMyResults);
