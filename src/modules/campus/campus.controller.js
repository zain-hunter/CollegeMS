import mongoose from 'mongoose';
import { AppError } from '../../utils/errors.js';
import * as service from './campus.service.js';
import {
  addLibraryCopiesSchema,
  createAnnouncementSchema,
  createComplaintSchema,
  createEventSchema,
  createInventoryItemSchema,
  createInventoryMovementSchema,
  createLibraryItemSchema,
  createTransportRouteSchema,
  complaintListQuerySchema,
  eventListQuerySchema,
  inventoryItemListQuerySchema,
  inventoryMovementListQuerySchema,
  libraryItemListQuerySchema,
  libraryLoanListQuerySchema,
  listAnnouncementsQuerySchema,
  transportAssignmentListQuerySchema,
  transportRouteListQuerySchema,
  reviewComplaintSchema,
  reviewLibraryLoanSchema,
  updateEventSchema,
  updateInventoryItemSchema,
  updateLibraryItemSchema,
  updateTransportRouteSchema,
} from './campus.validators.js';

function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new AppError(
      'Validation failed',
      422,
      result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    );
  }
  return result.data;
}

function parseId(value) {
  if (!mongoose.isValidObjectId(value)) throw new AppError('Invalid record ID', 400);
  return value;
}

function sendList(res, data) {
  res.json({ success: true, message: 'Request successful', data });
}

export async function listLibraryItems(req, res) {
  sendList(res, await service.listLibraryItems(req.user, parse(libraryItemListQuerySchema, req.query)));
}

export async function createLibraryItem(req, res) {
  const libraryItem = await service.createLibraryItem(parse(createLibraryItemSchema, req.body), req.user);
  res.status(201).json({ success: true, message: 'Library item created', data: { libraryItem } });
}

export async function updateLibraryItem(req, res) {
  const libraryItem = await service.updateLibraryItem(
    parseId(req.params.id),
    parse(updateLibraryItemSchema, req.body),
    req.user,
  );
  sendList(res, { libraryItem });
}

export async function addLibraryCopies(req, res) {
  const libraryItem = await service.addLibraryCopies(
    parseId(req.params.id),
    parse(addLibraryCopiesSchema, req.body).copies,
    req.user,
  );
  sendList(res, { libraryItem });
}

export async function listLibraryLoans(req, res) {
  sendList(res, await service.listLibraryLoans(req.user, parse(libraryLoanListQuerySchema, req.query)));
}

export async function requestLibraryLoan(req, res) {
  const libraryItem = await service.requestLibraryLoan(parseId(req.params.id), req.user);
  res.status(201).json({ success: true, message: 'Library loan requested', data: { libraryItem } });
}

export async function requestLibraryReturn(req, res) {
  const libraryItem = await service.requestLibraryReturn(
    parseId(req.params.id),
    parseId(req.params.loanId),
    req.user,
  );
  sendList(res, { libraryItem });
}

export async function reviewLibraryLoan(req, res) {
  const libraryItem = await service.reviewLibraryLoan(
    parseId(req.params.id),
    parseId(req.params.loanId),
    parse(reviewLibraryLoanSchema, req.body),
    req.user,
  );
  sendList(res, { libraryItem });
}

export async function listTransportRoutes(req, res) {
  sendList(res, await service.listTransportRoutes(req.user, parse(transportRouteListQuerySchema, req.query)));
}

export async function createTransportRoute(req, res) {
  const transportRoute = await service.createTransportRoute(
    parse(createTransportRouteSchema, req.body),
    req.user,
  );
  res.status(201).json({ success: true, message: 'Transport route created', data: { transportRoute } });
}

export async function updateTransportRoute(req, res) {
  const transportRoute = await service.updateTransportRoute(
    parseId(req.params.id),
    parse(updateTransportRouteSchema, req.body),
    req.user,
  );
  sendList(res, { transportRoute });
}

export async function assignTransportRoute(req, res) {
  const transportRoute = await service.assignTransportRoute(parseId(req.params.id), req.user);
  res.status(201).json({ success: true, message: 'Transport route assigned', data: { transportRoute } });
}

export async function cancelTransportAssignment(req, res) {
  const transportRoute = await service.cancelTransportAssignment(parseId(req.params.id), req.user);
  sendList(res, { transportRoute });
}

export async function listTransportAssignments(req, res) {
  sendList(
    res,
    await service.listTransportAssignments(req.user, parse(transportAssignmentListQuerySchema, req.query)),
  );
}

export async function listInventoryItems(req, res) {
  sendList(res, await service.listInventoryItems(req.user, parse(inventoryItemListQuerySchema, req.query)));
}

export async function createInventoryItem(req, res) {
  const inventoryItem = await service.createInventoryItem(
    parse(createInventoryItemSchema, req.body),
    req.user,
  );
  res.status(201).json({ success: true, message: 'Inventory item created', data: { inventoryItem } });
}

export async function updateInventoryItem(req, res) {
  const inventoryItem = await service.updateInventoryItem(
    parseId(req.params.id),
    parse(updateInventoryItemSchema, req.body),
    req.user,
  );
  sendList(res, { inventoryItem });
}

export async function createInventoryMovement(req, res) {
  const inventoryItem = await service.createInventoryMovement(
    parseId(req.params.id),
    parse(createInventoryMovementSchema, req.body),
    req.user,
  );
  res.status(201).json({ success: true, message: 'Inventory movement recorded', data: { inventoryItem } });
}

export async function listInventoryMovements(req, res) {
  sendList(
    res,
    await service.listInventoryMovements(req.user, parse(inventoryMovementListQuerySchema, req.query)),
  );
}

export async function listComplaints(req, res) {
  sendList(res, await service.listComplaints(req.user, parse(complaintListQuerySchema, req.query)));
}

export async function createComplaint(req, res) {
  const complaint = await service.createComplaint(parse(createComplaintSchema, req.body), req.user);
  res.status(201).json({ success: true, message: 'Complaint submitted', data: { complaint } });
}

export async function getComplaint(req, res) {
  const complaint = await service.getComplaint(parseId(req.params.id), req.user);
  sendList(res, { complaint });
}

export async function reviewComplaint(req, res) {
  const complaint = await service.reviewComplaint(
    parseId(req.params.id),
    parse(reviewComplaintSchema, req.body),
    req.user,
  );
  sendList(res, { complaint });
}

export async function listEvents(req, res) {
  sendList(res, await service.listEvents(req.user, parse(eventListQuerySchema, req.query)));
}

export async function createEvent(req, res) {
  const event = await service.createEvent(parse(createEventSchema, req.body), req.user);
  res.status(201).json({ success: true, message: 'Event created', data: { event } });
}

export async function updateEvent(req, res) {
  const event = await service.updateEvent(
    parseId(req.params.id),
    parse(updateEventSchema, req.body),
    req.user,
  );
  sendList(res, { event });
}

export async function registerForEvent(req, res) {
  const event = await service.registerForEvent(parseId(req.params.id), req.user);
  res.status(201).json({ success: true, message: 'Event registration created', data: { event } });
}

export async function unregisterFromEvent(req, res) {
  const event = await service.unregisterFromEvent(parseId(req.params.id), req.user);
  sendList(res, { event });
}

export async function listAnnouncements(req, res) {
  sendList(
    res,
    await service.listAnnouncements(req.user, parse(listAnnouncementsQuerySchema, req.query)),
  );
}

export async function createAnnouncement(req, res) {
  const announcement = await service.createAnnouncement(
    parse(createAnnouncementSchema, req.body),
    req.user,
  );
  res.status(201).json({ success: true, message: 'Announcement draft created', data: { announcement } });
}

export async function publishAnnouncement(req, res) {
  const announcement = await service.publishAnnouncement(parseId(req.params.id), req.user);
  sendList(res, { announcement });
}
