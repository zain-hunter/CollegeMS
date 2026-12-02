import { Router } from 'express';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { requireCsrf } from '../../middleware/csrf.js';
import * as controller from './academic.controller.js';

export const academicRoutes = Router();

/**
 * @openapi
 * /departments:
 *   get:
 *     summary: List departments (HODs are limited to their own department)
 *     tags: [Academic]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
 *     responses:
 *       200: { description: Paginated departments }
 *   post:
 *     summary: Create a department
 *     tags: [Academic]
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
 *             required: [name, code]
 *             properties:
 *               name: { type: string, minLength: 2, maxLength: 120 }
 *               code: { type: string, minLength: 2, maxLength: 12 }
 *               description: { type: string, maxLength: 500 }
 *     responses:
 *       201: { description: Department created }
 *       403: { description: Role denied or invalid CSRF token }
 * /departments/{id}:
 *   get:
 *     summary: Get a department
 *     tags: [Academic]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Department details }
 *       404: { description: Department not found }
 *   patch:
 *     summary: Update a department
 *     tags: [Academic]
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
 *       200: { description: Department updated }
 *       403: { description: Role denied or invalid CSRF token }
 * /courses:
 *   get:
 *     summary: List courses visible to the authenticated user
 *     tags: [Academic]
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
 *       200: { description: Paginated courses }
 *   post:
 *     summary: Create a course in a department managed by the caller
 *     tags: [Academic]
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
 *             required: [departmentId, code, name, credits]
 *             properties:
 *               departmentId: { type: string }
 *               code: { type: string }
 *               name: { type: string }
 *               credits: { type: integer, minimum: 1, maximum: 30 }
 *     responses:
 *       201: { description: Course created }
 *       403: { description: Role denied, department scope denied, or invalid CSRF token }
 * /courses/{id}:
 *   get:
 *     summary: Get a course visible to the authenticated user
 *     tags: [Academic]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Course details }
 *       403: { description: Course access denied }
 *   patch:
 *     summary: Update a course
 *     tags: [Academic]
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
 *       200: { description: Course updated }
 *       403: { description: Department scope denied or invalid CSRF token }
 * /classes:
 *   get:
 *     summary: List class sections visible to the authenticated user
 *     tags: [Academic]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
 *       - in: query
 *         name: courseId
 *         schema: { type: string }
 *     responses:
 *       200: { description: Paginated class sections }
 *   post:
 *     summary: Create a class section
 *     tags: [Academic]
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
 *             required: [courseId, name, academicYear, term]
 *             properties:
 *               courseId: { type: string }
 *               name: { type: string }
 *               academicYear: { type: string, pattern: '^\d{4}-\d{4}$' }
 *               term: { type: integer, minimum: 1, maximum: 4 }
 *               capacity: { type: integer, minimum: 1, maximum: 1000, default: 100 }
 *     responses:
 *       201: { description: Class section created }
 * /classes/{id}:
 *   get:
 *     summary: Get an authorized class section
 *     tags: [Academic]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Class section and course details }
 *       403: { description: Class access denied }
 *   patch:
 *     summary: Update a class section
 *     tags: [Academic]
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
 *       200: { description: Class section updated }
 * /enrollments:
 *   get:
 *     summary: List enrollments scoped to the caller
 *     tags: [Academic]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
 *     responses:
 *       200: { description: Paginated student enrollments }
 *   post:
 *     summary: Enroll a student in an active class section
 *     tags: [Academic]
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
 *             required: [studentId, classSectionId]
 *             properties:
 *               studentId: { type: string }
 *               classSectionId: { type: string }
 *     responses:
 *       201: { description: Student enrolled }
 *       409: { description: Duplicate enrollment or class at capacity }
 * /enrollments/{id}:
 *   patch:
 *     summary: Change enrollment status
 *     tags: [Academic]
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
 *               status: { type: string, enum: [active, withdrawn, completed] }
 *     responses:
 *       200: { description: Enrollment updated }
 * /teaching-assignments:
 *   get:
 *     summary: List teaching assignments scoped to the caller
 *     tags: [Academic]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Paginated teaching assignments }
 *   post:
 *     summary: Assign a teacher to an active class section
 *     tags: [Academic]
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
 *             required: [teacherId, classSectionId]
 *             properties:
 *               teacherId: { type: string }
 *               classSectionId: { type: string }
 *     responses:
 *       201: { description: Teacher assigned }
 * /teaching-assignments/{id}:
 *   delete:
 *     summary: Remove a teaching assignment
 *     tags: [Academic]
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
 *       200: { description: Teaching assignment removed }
 */
const departmentReaders = authorizeRoles('admin', 'principal', 'vice_principal', 'hod');
const departmentWriters = authorizeRoles('admin', 'principal', 'vice_principal');
const courseReaders = authorizeRoles(
  'admin', 'principal', 'vice_principal', 'hod', 'teacher', 'student', 'exam_officer', 'admission_officer',
);
const courseWriters = authorizeRoles('admin', 'principal', 'vice_principal', 'hod');
const classReaders = authorizeRoles(
  'admin', 'principal', 'vice_principal', 'hod', 'teacher', 'student', 'exam_officer', 'admission_officer',
);
const enrollmentReaders = authorizeRoles(
  'admin', 'principal', 'vice_principal', 'hod', 'teacher', 'student', 'admission_officer',
);
const enrollmentWriters = authorizeRoles('admin', 'admission_officer');
const assignmentReaders = authorizeRoles('admin', 'principal', 'vice_principal', 'hod', 'teacher');
const assignmentWriters = authorizeRoles('admin', 'principal', 'vice_principal', 'hod');

academicRoutes.get('/departments', authenticate, departmentReaders, controller.listDepartments);
academicRoutes.post('/departments', authenticate, departmentWriters, requireCsrf, controller.createDepartment);
academicRoutes.get('/departments/:id', authenticate, departmentReaders, controller.getDepartment);
academicRoutes.patch('/departments/:id', authenticate, departmentWriters, requireCsrf, controller.updateDepartment);

academicRoutes.get('/courses', authenticate, courseReaders, controller.listCourses);
academicRoutes.post('/courses', authenticate, courseWriters, requireCsrf, controller.createCourse);
academicRoutes.get('/courses/:id', authenticate, courseReaders, controller.getCourse);
academicRoutes.patch('/courses/:id', authenticate, courseWriters, requireCsrf, controller.updateCourse);

academicRoutes.get('/classes', authenticate, classReaders, controller.listClasses);
academicRoutes.post('/classes', authenticate, courseWriters, requireCsrf, controller.createClass);
academicRoutes.get('/classes/:id', authenticate, classReaders, controller.getClass);
academicRoutes.patch('/classes/:id', authenticate, courseWriters, requireCsrf, controller.updateClass);

academicRoutes.get('/enrollments', authenticate, enrollmentReaders, controller.listEnrollments);
academicRoutes.post('/enrollments', authenticate, enrollmentWriters, requireCsrf, controller.createEnrollment);
academicRoutes.patch('/enrollments/:id', authenticate, enrollmentWriters, requireCsrf, controller.updateEnrollment);

academicRoutes.get('/teaching-assignments', authenticate, assignmentReaders, controller.listTeachingAssignments);
academicRoutes.post('/teaching-assignments', authenticate, assignmentWriters, requireCsrf, controller.createTeachingAssignment);
academicRoutes.delete('/teaching-assignments/:id', authenticate, assignmentWriters, requireCsrf, controller.deleteTeachingAssignment);
