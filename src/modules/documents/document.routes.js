import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { requireCsrf } from '../../middleware/csrf.js';
import { receiveDocumentUpload } from './document.storage.js';
import * as controller from './document.controller.js';

export const documentRoutes = Router();

/**
 * @openapi
 * /documents:
 *   get:
 *     summary: List documents visible to the authenticated user
 *     description: Owners see their own files. HODs see files in their department. Designated officers see only their operational document categories; institution managers can see all.
 *     tags: [Documents]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *       - in: query
 *         name: category
 *         schema: { type: string, enum: [academic, admission, certificate, employment, finance, identity, other] }
 *       - in: query
 *         name: ownerUserId
 *         schema: { type: string }
 *     responses:
 *       200: { description: Paginated visible document metadata }
 *       401: { description: Authentication required }
 *   post:
 *     summary: Upload a private document
 *     description: Accepts PDF, JPEG, PNG, and DOCX up to 10 MB. Files are stored outside the application directory under generated names. Users upload for themselves; authorized staff may upload for users within their category or department scope.
 *     tags: [Documents]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: header
 *         name: X-CSRF-Token
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [file]
 *             properties:
 *               file: { type: string, format: binary }
 *               category: { type: string, enum: [academic, admission, certificate, employment, finance, identity, other] }
 *               ownerUserId: { type: string, description: Optional target user; requires staff authorization. }
 *     responses:
 *       201: { description: Document metadata; storage details are not returned }
 *       413: { description: File exceeds the 10 MB limit }
 *       422: { description: Unsupported or invalid file content }
 * /documents/{id}/download:
 *   get:
 *     summary: Download a private document as an attachment
 *     description: Requires authentication and document ownership, category permission, department scope, or institution-manager access.
 *     tags: [Documents]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Verified document file, served as an attachment }
 *       404: { description: Document not found or not visible to caller }
 */
documentRoutes.get('/', authenticate, controller.listDocuments);
documentRoutes.post(
  '/',
  authenticate,
  requireCsrf,
  receiveDocumentUpload,
  controller.createDocument,
);
documentRoutes.get('/:id/download', authenticate, controller.downloadDocument);
