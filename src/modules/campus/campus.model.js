import mongoose from 'mongoose';
import { ROLES } from '../../config/constants.js';

const libraryLoanSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['requested', 'issued', 'return_requested', 'returned', 'rejected'],
      default: 'requested',
    },
    requestedAt: { type: Date, default: Date.now },
    issuedAt: { type: Date, default: null },
    dueAt: { type: Date, default: null },
    returnedAt: { type: Date, default: null },
    issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewNote: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: false },
);

const libraryItemSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, uppercase: true, trim: true, maxlength: 32 },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    author: { type: String, required: true, trim: true, maxlength: 160 },
    category: { type: String, trim: true, maxlength: 80, default: '' },
    totalCopies: { type: Number, required: true, min: 1, max: 10000 },
    availableCopies: { type: Number, required: true, min: 0, default: 0 },
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
    loans: { type: [libraryLoanSchema], default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);
libraryItemSchema.index({ code: 1 }, { unique: true });
libraryItemSchema.index({ title: 1, author: 1 });

const transportAssignmentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['active', 'cancelled'], default: 'active' },
    assignedAt: { type: Date, default: Date.now },
    cancelledAt: { type: Date, default: null },
  },
  { timestamps: false },
);

const transportRouteSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, uppercase: true, trim: true, maxlength: 24 },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    stops: [{
      _id: false,
      name: { type: String, required: true, trim: true, maxlength: 120 },
      order: { type: Number, required: true, min: 1 },
    }],
    departureTime: { type: String, required: true },
    capacity: { type: Number, required: true, min: 1, max: 1000 },
    availableSeats: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
    assignments: { type: [transportAssignmentSchema], default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);
transportRouteSchema.index({ code: 1 }, { unique: true });

const inventoryMovementSchema = new mongoose.Schema(
  {
    direction: { type: String, enum: ['receive', 'issue'], required: true },
    quantity: { type: Number, required: true, min: 1 },
    reason: { type: String, required: true, trim: true, maxlength: 500 },
    issuedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: false },
);

const inventoryItemSchema = new mongoose.Schema(
  {
    sku: { type: String, required: true, uppercase: true, trim: true, maxlength: 32 },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    unit: { type: String, required: true, trim: true, maxlength: 40 },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    quantityOnHand: { type: Number, required: true, min: 0, max: 1000000000, default: 0 },
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
    movements: { type: [inventoryMovementSchema], default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);
inventoryItemSchema.index({ sku: 1 }, { unique: true });

const complaintHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ['submitted', 'under_review', 'resolved', 'rejected'], required: true },
    note: { type: String, trim: true, maxlength: 500, default: '' },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    at: { type: Date, default: Date.now },
  },
  { timestamps: false },
);

const complaintSchema = new mongoose.Schema(
  {
    requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null, index: true },
    category: {
      type: String,
      enum: ['academic', 'facilities', 'safety', 'transport', 'library', 'other'],
      required: true,
    },
    subject: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, required: true, trim: true, maxlength: 4000 },
    status: {
      type: String,
      enum: ['submitted', 'under_review', 'resolved', 'rejected'],
      default: 'submitted',
      index: true,
    },
    history: { type: [complaintHistorySchema], default: [] },
  },
  { timestamps: true },
);
complaintSchema.index({ department: 1, status: 1, createdAt: -1 });

const eventRegistrationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    registeredAt: { type: Date, default: Date.now },
  },
  { timestamps: false },
);

const campusEventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    category: {
      type: String,
      enum: ['academic', 'cultural', 'sports', 'administrative', 'other'],
      required: true,
    },
    description: { type: String, required: true, trim: true, maxlength: 4000 },
    location: { type: String, required: true, trim: true, maxlength: 200 },
    startsAt: { type: Date, required: true, index: true },
    endsAt: { type: Date, required: true },
    capacity: { type: Number, required: true, min: 1, max: 100000 },
    audienceRoles: [{ type: String, enum: ROLES }],
    status: { type: String, enum: ['draft', 'published', 'cancelled'], default: 'published', index: true },
    registrations: { type: [eventRegistrationSchema], default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);
campusEventSchema.index({ status: 1, startsAt: 1 });

const announcementSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    body: { type: String, required: true, trim: true, maxlength: 8000 },
    audienceRoles: [{ type: String, enum: ROLES }],
    audienceDepartment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
      index: true,
    },
    status: { type: String, enum: ['draft', 'published', 'archived'], default: 'draft', index: true },
    publishedAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);
announcementSchema.index({ status: 1, publishedAt: -1 });

export const LibraryItem =
  mongoose.models.LibraryItem || mongoose.model('LibraryItem', libraryItemSchema);
export const TransportRoute =
  mongoose.models.TransportRoute || mongoose.model('TransportRoute', transportRouteSchema);
export const InventoryItem =
  mongoose.models.InventoryItem || mongoose.model('InventoryItem', inventoryItemSchema);
export const Complaint =
  mongoose.models.Complaint || mongoose.model('Complaint', complaintSchema);
export const CampusEvent =
  mongoose.models.CampusEvent || mongoose.model('CampusEvent', campusEventSchema);
export const Announcement =
  mongoose.models.Announcement || mongoose.model('Announcement', announcementSchema);
