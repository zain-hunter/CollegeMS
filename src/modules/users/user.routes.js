import { Router } from 'express';
import { authenticate, authorizeRoles, authorizePermissions } from '../../middleware/auth.js';
import { requireCsrf } from '../../middleware/csrf.js';
import * as controller from './user.controller.js';

export const userRoutes = Router();

/**
 * @openapi
 * /users:
 *   get:
 *     summary: List user accounts
 *     tags: [Users]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
 *       - in: query
 *         name: role
 *         schema: { type: string }
 *       - in: query
 *         name: status
 *         schema: { type: string }
 *       - in: query
 *         name: department
 *         schema: { type: string }
 *     responses:
 *       200: { description: Paginated users in data.items and data.pagination }
 *       401: { description: Authentication required }
 *       403: { description: Role not permitted }
 *   post:
 *     summary: Create a user account
 *     tags: [Users]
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
 *             required: [name, email, password, role]
 *             properties:
 *               name: { type: string }
 *               email: { type: string, format: email }
 *               password: { type: string, format: password, minLength: 12 }
 *               role:
 *                 type: string
 *                 enum: [student, teacher, hod, vice_principal, principal, admission_officer, accountant, hr_officer, exam_officer, admin]
 *               permissions: { type: array, items: { type: string } }
 *               department: { type: string, nullable: true }
 *               status: { type: string }
 *     responses:
 *       201: { description: User created }
 *       403: { description: Permission denied or invalid CSRF token }
 *       409: { description: Duplicate email }
 *       422: { description: Validation error }
 * /users/{id}:
 *   get:
 *     summary: Get a user account by ID
 *     tags: [Users]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: User details }
 *       404: { description: User not found }
 *   patch:
 *     summary: Update user account fields
 *     tags: [Users]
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
 *             properties:
 *               name: { type: string }
 *               role: { type: string }
 *               permissions: { type: array, items: { type: string } }
 *               department: { type: string, nullable: true }
 *               status: { type: string }
 *     responses:
 *       200: { description: User updated }
 *       403: { description: Permission denied or invalid CSRF token }
 *       404: { description: User not found }
 *       422: { description: Validation error }
 */
userRoutes.use(authenticate);
userRoutes.get('/', authorizeRoles('admin', 'hr_officer', 'principal', 'vice_principal'), controller.list);
userRoutes.post('/', authorizeRoles('admin'), authorizePermissions('users:create'), requireCsrf, controller.create);
userRoutes.get('/:id', authorizeRoles('admin', 'hr_officer', 'principal', 'vice_principal'), controller.get);
userRoutes.patch('/:id', authorizeRoles('admin'), authorizePermissions('users:update'), requireCsrf, controller.update);
