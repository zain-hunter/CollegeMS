import { Router } from 'express';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { requireCsrf } from '../../middleware/csrf.js';
import * as controller from './notification.controller.js';

export const notificationRoutes = Router();

/**
 * @openapi
 * /notifications:
 *   get:
 *     summary: List the authenticated user's in-app notifications
 *     tags: [Notifications]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [read, unread] }
 *     responses:
 *       200: { description: Paginated private inbox and unread count }
 *   post:
 *     summary: Send in-app notifications to an explicit user, role/department, or all active users
 *     description: Only administrators can target all active users. HODs are restricted to their assigned department. No email, SMS, or push delivery is performed.
 *     tags: [Notifications]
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
 *             required: [title, body]
 *             properties:
 *               title: { type: string, minLength: 3, maxLength: 160 }
 *               body: { type: string, minLength: 3, maxLength: 4000 }
 *               category: { type: string, enum: [general, academic, attendance, finance, admissions, exams, campus, security] }
 *               recipientUserId: { type: string }
 *               audienceRole: { type: string }
 *               departmentId: { type: string }
 *               allActiveUsers: { type: boolean, description: Administrator only; cannot be combined with another target. }
 *     responses:
 *       201: { description: Number of recipient notifications created }
 *       403: { description: Sender role or target scope denied }
 *       422: { description: Invalid or empty target }
 * /notifications/unread-count:
 *   get:
 *     summary: Get the authenticated user's unread notification count
 *     tags: [Notifications]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Unread count }
 * /notifications/read-all:
 *   patch:
 *     summary: Mark all of the authenticated user's notifications as read
 *     tags: [Notifications]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: header
 *         name: X-CSRF-Token
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Number of notifications updated }
 * /notifications/{id}:
 *   patch:
 *     summary: Change read state of a notification owned by the authenticated user
 *     tags: [Notifications]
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
 *             required: [isRead]
 *             properties:
 *               isRead: { type: boolean }
 *     responses:
 *       200: { description: Notification read state updated }
 *       404: { description: Notification not found or not owned by caller }
 */
const notificationSenders = authorizeRoles('admin', 'principal', 'vice_principal', 'hod');

notificationRoutes.get('/unread-count', authenticate, controller.getUnreadCount);
notificationRoutes.get('/', authenticate, controller.listNotifications);
notificationRoutes.post(
  '/',
  authenticate,
  notificationSenders,
  requireCsrf,
  controller.createNotification,
);
notificationRoutes.patch('/read-all', authenticate, requireCsrf, controller.markAllNotificationsRead);
notificationRoutes.patch('/:id', authenticate, requireCsrf, controller.updateNotification);
