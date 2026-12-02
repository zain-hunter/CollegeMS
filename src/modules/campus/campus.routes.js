import { Router } from 'express';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { requireCsrf } from '../../middleware/csrf.js';
import * as controller from './campus.controller.js';

export const campusRoutes = Router();

/**
 * @openapi
 * /campus/library/items:
 *   get:
 *     summary: List active library items
 *     tags: [Campus services]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *     responses:
 *       200: { description: Paginated catalogue; circulation records are not included }
 *   post:
 *     summary: Create a library item
 *     tags: [Campus services]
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
 *             required: [code, title, author, copies]
 *             properties:
 *               code: { type: string }
 *               title: { type: string }
 *               author: { type: string }
 *               category: { type: string }
 *               copies: { type: integer, minimum: 1 }
 *     responses:
 *       201: { description: Library item created }
 * /campus/library/items/{id}:
 *   patch:
 *     summary: Update library item details or status
 *     tags: [Campus services]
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
 *               title: { type: string }
 *               author: { type: string }
 *               category: { type: string }
 *               status: { type: string, enum: [active, inactive] }
 *     responses:
 *       200: { description: Updated library item }
 * /campus/library/items/{id}/copies:
 *   post:
 *     summary: Add copies without changing issued-loan counts
 *     tags: [Campus services]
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
 *             required: [copies]
 *             properties:
 *               copies: { type: integer, minimum: 1, maximum: 10000 }
 *     responses:
 *       200: { description: Copy count increased }
 * /campus/library/loans:
 *   get:
 *     summary: List library loans; students and teachers see only their own
 *     tags: [Campus services]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *     responses:
 *       200: { description: Paginated loan records }
 * /campus/library/items/{id}/loans:
 *   post:
 *     summary: Request a library loan for the authenticated student or teacher
 *     tags: [Campus services]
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
 *       201: { description: Loan request created }
 *       409: { description: A pending or active loan already exists for this item }
 * /campus/library/items/{id}/loans/{loanId}/return:
 *   post:
 *     summary: Request return of the authenticated user's issued loan
 *     tags: [Campus services]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *       - in: path
 *         name: loanId
 *         required: true
 *         schema: { type: string }
 *       - in: header
 *         name: X-CSRF-Token
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Return request recorded }
 * /campus/library/items/{id}/loans/{loanId}/review:
 *   patch:
 *     summary: Issue, reject, or complete a return for a library loan
 *     tags: [Campus services]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *       - in: path
 *         name: loanId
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
 *               status: { type: string, enum: [issued, rejected, returned] }
 *               note: { type: string, maxLength: 500 }
 *     responses:
 *       200: { description: Loan state changed atomically with available-copy count }
 *       409: { description: Loan state is stale or no copy is available }
 * /campus/transport/routes:
 *   get:
 *     summary: List active transport routes
 *     tags: [Campus services]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *     responses:
 *       200: { description: Paginated routes and remaining seats }
 *   post:
 *     summary: Create a route with ordered stops and a seat capacity
 *     tags: [Campus services]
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
 *             required: [code, name, stops, departureTime, capacity]
 *             properties:
 *               code: { type: string }
 *               name: { type: string }
 *               stops: { type: array, items: { type: object, required: [name, order], properties: { name: { type: string }, order: { type: integer } } } }
 *               departureTime: { type: string, pattern: '^(?:[01]\d|2[0-3]):[0-5]\d$' }
 *               capacity: { type: integer, minimum: 1, maximum: 1000 }
 *     responses:
 *       201: { description: Route created }
 * /campus/transport/routes/{id}:
 *   patch:
 *     summary: Update route details or deactivate an unassigned route
 *     tags: [Campus services]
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
 *               stops: { type: array, items: { type: object, required: [name, order], properties: { name: { type: string }, order: { type: integer } } } }
 *               departureTime: { type: string, pattern: '^(?:[01]\d|2[0-3]):[0-5]\d$' }
 *               status: { type: string, enum: [active, inactive] }
 *     responses:
 *       200: { description: Route updated }
 *       409: { description: Active assignments prevent deactivation }
 * /campus/transport/routes/{id}/assign:
 *   post:
 *     summary: Assign the authenticated student or teacher to an available seat
 *     tags: [Campus services]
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
 *       201: { description: Seat reserved atomically }
 *       409: { description: Route is full or the user already has an active assignment }
 * /campus/transport/routes/{id}/cancel:
 *   post:
 *     summary: Cancel the authenticated user's active route assignment
 *     tags: [Campus services]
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
 *       200: { description: Assignment cancelled and seat released }
 * /campus/transport/assignments:
 *   get:
 *     summary: List own assignments; campus managers can list all assignments
 *     tags: [Campus services]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *     responses:
 *       200: { description: Paginated transport assignments }
 * /campus/inventory/items:
 *   get:
 *     summary: List active inventory items
 *     tags: [Campus services]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *     responses:
 *       200: { description: Paginated items without movement history }
 *   post:
 *     summary: Create an inventory item
 *     tags: [Campus services]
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
 *             required: [sku, name, unit]
 *             properties:
 *               sku: { type: string }
 *               name: { type: string }
 *               unit: { type: string }
 *               location: { type: string }
 *     responses:
 *       201: { description: Inventory item created with zero stock }
 * /campus/inventory/items/{id}:
 *   patch:
 *     summary: Update inventory item details or status
 *     tags: [Campus services]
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
 *               unit: { type: string }
 *               location: { type: string }
 *               status: { type: string, enum: [active, inactive] }
 *     responses:
 *       200: { description: Inventory item updated }
 * /campus/inventory/items/{id}/movements:
 *   post:
 *     summary: Receive or issue stock with a reason and immutable movement history
 *     tags: [Campus services]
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
 *             required: [direction, quantity, reason]
 *             properties:
 *               direction: { type: string, enum: [receive, issue] }
 *               quantity: { type: integer, minimum: 1 }
 *               reason: { type: string, minLength: 5, maxLength: 500 }
 *               issuedToUserId: { type: string }
 *     responses:
 *       201: { description: Movement recorded with an atomic stock update }
 *       409: { description: Insufficient stock or inactive item }
 * /campus/inventory/movements:
 *   get:
 *     summary: List inventory movement history; students and teachers see only issues to themselves
 *     tags: [Campus services]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *     responses:
 *       200: { description: Paginated movement history }
 * /campus/complaints:
 *   get:
 *     summary: List own complaints or role-scoped management complaints
 *     tags: [Campus services]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *     responses:
 *       200: { description: Paginated private complaints with review history }
 *   post:
 *     summary: Submit a private complaint attached to the authenticated user's department
 *     tags: [Campus services]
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
 *             required: [category, subject, description]
 *             properties:
 *               category: { type: string, enum: [academic, facilities, safety, transport, library, other] }
 *               subject: { type: string, minLength: 3, maxLength: 160 }
 *               description: { type: string, minLength: 10, maxLength: 4000 }
 *     responses:
 *       201: { description: Complaint submitted }
 * /campus/complaints/{id}:
 *   get:
 *     summary: Get own complaint or one visible to management
 *     tags: [Campus services]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Complaint and audit history }
 *       404: { description: Complaint not found or not visible }
 * /campus/complaints/{id}/review:
 *   patch:
 *     summary: Record a department-scoped complaint decision and audit note
 *     tags: [Campus services]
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
 *             required: [status, note]
 *             properties:
 *               status: { type: string, enum: [under_review, resolved, rejected] }
 *               note: { type: string, minLength: 3, maxLength: 500 }
 *     responses:
 *       200: { description: Complaint status and review history updated }
 *       403: { description: Reviewer is outside the complaint department }
 * /campus/events:
 *   get:
 *     summary: List events visible to the caller
 *     tags: [Campus services]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *     responses:
 *       200: { description: Paginated events without attendee identities }
 *   post:
 *     summary: Create and publish an event
 *     tags: [Campus services]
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
 *             required: [title, category, description, location, startsAt, endsAt, capacity]
 *             properties:
 *               title: { type: string }
 *               category: { type: string, enum: [academic, cultural, sports, administrative, other] }
 *               description: { type: string }
 *               location: { type: string }
 *               startsAt: { type: string, format: date-time }
 *               endsAt: { type: string, format: date-time }
 *               capacity: { type: integer, minimum: 1, maximum: 100000 }
 *               audienceRoles: { type: array, items: { type: string } }
 *     responses:
 *       201: { description: Event published }
 * /campus/events/{id}:
 *   patch:
 *     summary: Cancel or republish an event
 *     tags: [Campus services]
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
 *               status: { type: string, enum: [published, cancelled] }
 *     responses:
 *       200: { description: Event updated }
 * /campus/events/{id}/register:
 *   post:
 *     summary: Register the authenticated user for an available event
 *     tags: [Campus services]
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
 *       201: { description: Registration created atomically }
 *       409: { description: Event is full or already registered }
 * /campus/events/{id}/unregister:
 *   post:
 *     summary: Remove the authenticated user's event registration
 *     tags: [Campus services]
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
 *       200: { description: Registration removed }
 * /campus/announcements:
 *   get:
 *     summary: List published announcements visible to the caller
 *     tags: [Campus services]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *       - in: query
 *         name: mine
 *         schema: { type: string, enum: ['true', 'false'] }
 *     responses:
 *       200: { description: Paginated audience-filtered announcements }
 *   post:
 *     summary: Create a draft announcement; HOD drafts are restricted to their department
 *     tags: [Campus services]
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
 *               body: { type: string, minLength: 5, maxLength: 8000 }
 *               audienceRoles: { type: array, items: { type: string } }
 *               departmentId: { type: string, description: HODs are forced to their assigned department. }
 *     responses:
 *       201: { description: Draft created }
 * /campus/announcements/{id}/publish:
 *   patch:
 *     summary: Publish an announcement after role and department scope checks
 *     tags: [Campus services]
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
 *       200: { description: Announcement published }
 */
const campusOperators = authorizeRoles('admin', 'principal', 'vice_principal');
const inventoryReaders = authorizeRoles(
  'admin', 'principal', 'vice_principal', 'hod', 'accountant', 'hr_officer',
);
const inventoryMovementReaders = authorizeRoles(
  'admin', 'principal', 'vice_principal', 'hod', 'accountant', 'hr_officer', 'student', 'teacher',
);
const complaintReviewers = authorizeRoles('admin', 'principal', 'vice_principal', 'hod');
const announcementWriters = authorizeRoles('admin', 'principal', 'vice_principal', 'hod');

campusRoutes.get('/library/items', authenticate, controller.listLibraryItems);
campusRoutes.post('/library/items', authenticate, campusOperators, requireCsrf, controller.createLibraryItem);
campusRoutes.patch('/library/items/:id', authenticate, campusOperators, requireCsrf, controller.updateLibraryItem);
campusRoutes.post(
  '/library/items/:id/copies',
  authenticate,
  campusOperators,
  requireCsrf,
  controller.addLibraryCopies,
);
campusRoutes.get('/library/loans', authenticate, controller.listLibraryLoans);
campusRoutes.post(
  '/library/items/:id/loans',
  authenticate,
  authorizeRoles('student', 'teacher'),
  requireCsrf,
  controller.requestLibraryLoan,
);
campusRoutes.post(
  '/library/items/:id/loans/:loanId/return',
  authenticate,
  authorizeRoles('student', 'teacher'),
  requireCsrf,
  controller.requestLibraryReturn,
);
campusRoutes.patch(
  '/library/items/:id/loans/:loanId/review',
  authenticate,
  campusOperators,
  requireCsrf,
  controller.reviewLibraryLoan,
);

campusRoutes.get('/transport/routes', authenticate, controller.listTransportRoutes);
campusRoutes.post('/transport/routes', authenticate, campusOperators, requireCsrf, controller.createTransportRoute);
campusRoutes.patch(
  '/transport/routes/:id',
  authenticate,
  campusOperators,
  requireCsrf,
  controller.updateTransportRoute,
);
campusRoutes.post(
  '/transport/routes/:id/assign',
  authenticate,
  authorizeRoles('student', 'teacher'),
  requireCsrf,
  controller.assignTransportRoute,
);
campusRoutes.post(
  '/transport/routes/:id/cancel',
  authenticate,
  authorizeRoles('student', 'teacher'),
  requireCsrf,
  controller.cancelTransportAssignment,
);
campusRoutes.get('/transport/assignments', authenticate, controller.listTransportAssignments);

campusRoutes.get('/inventory/items', authenticate, inventoryReaders, controller.listInventoryItems);
campusRoutes.post(
  '/inventory/items',
  authenticate,
  campusOperators,
  requireCsrf,
  controller.createInventoryItem,
);
campusRoutes.patch(
  '/inventory/items/:id',
  authenticate,
  campusOperators,
  requireCsrf,
  controller.updateInventoryItem,
);
campusRoutes.post(
  '/inventory/items/:id/movements',
  authenticate,
  campusOperators,
  requireCsrf,
  controller.createInventoryMovement,
);
campusRoutes.get(
  '/inventory/movements',
  authenticate,
  inventoryMovementReaders,
  controller.listInventoryMovements,
);

campusRoutes.get('/complaints', authenticate, controller.listComplaints);
campusRoutes.post('/complaints', authenticate, requireCsrf, controller.createComplaint);
campusRoutes.get('/complaints/:id', authenticate, controller.getComplaint);
campusRoutes.patch(
  '/complaints/:id/review',
  authenticate,
  complaintReviewers,
  requireCsrf,
  controller.reviewComplaint,
);

campusRoutes.get('/events', authenticate, controller.listEvents);
campusRoutes.post('/events', authenticate, campusOperators, requireCsrf, controller.createEvent);
campusRoutes.patch('/events/:id', authenticate, campusOperators, requireCsrf, controller.updateEvent);
campusRoutes.post(
  '/events/:id/register',
  authenticate,
  requireCsrf,
  controller.registerForEvent,
);
campusRoutes.post(
  '/events/:id/unregister',
  authenticate,
  requireCsrf,
  controller.unregisterFromEvent,
);

campusRoutes.get('/announcements', authenticate, controller.listAnnouncements);
campusRoutes.post(
  '/announcements',
  authenticate,
  announcementWriters,
  requireCsrf,
  controller.createAnnouncement,
);
campusRoutes.patch(
  '/announcements/:id/publish',
  authenticate,
  announcementWriters,
  requireCsrf,
  controller.publishAnnouncement,
);
