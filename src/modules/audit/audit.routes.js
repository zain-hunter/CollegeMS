import { Router } from 'express';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import * as controller from './audit.controller.js';

export const auditRoutes = Router();

/**
 * @openapi
 * /audit-logs:
 *   get:
 *     summary: List audit events (administrators only)
 *     description: Paginated authenticated write attempts with the URL path and resource identifiers, but without query strings, request bodies, credentials, IP addresses, or uploaded filenames. Events expire after 90 days.
 *     tags: [Audit]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *       - in: query
 *         name: actorId
 *         schema: { type: string }
 *       - in: query
 *         name: method
 *         schema: { type: string, enum: [POST, PUT, PATCH, DELETE] }
 *       - in: query
 *         name: resource
 *         schema: { type: string, maxLength: 512 }
 *       - in: query
 *         name: statusCode
 *         schema: { type: integer, minimum: 100, maximum: 599 }
 *       - in: query
 *         name: outcome
 *         schema: { type: string, enum: [success, failure] }
 *       - in: query
 *         name: from
 *         schema: { type: string, format: date-time }
 *       - in: query
 *         name: to
 *         schema: { type: string, format: date-time }
 *     responses:
 *       200: { description: Paginated audit events }
 *       403: { description: Administrator role required }
 * /audit-logs/{id}:
 *   get:
 *     summary: Read one audit event (administrators only)
 *     tags: [Audit]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Audit event }
 *       404: { description: Audit event not found }
 */
auditRoutes.get('/', authenticate, authorizeRoles('admin'), controller.listAuditLogs);
auditRoutes.get('/:id', authenticate, authorizeRoles('admin'), controller.getAuditLog);
