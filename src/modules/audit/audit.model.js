import mongoose from 'mongoose';
import { ROLES } from '../../config/constants.js';

const AUDIT_RETENTION_SECONDS = 90 * 24 * 60 * 60;

const auditLogSchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    actorRole: { type: String, enum: ROLES, required: true, immutable: true },
    method: {
      type: String,
      enum: ['POST', 'PUT', 'PATCH', 'DELETE'],
      required: true,
      immutable: true,
    },
    resource: { type: String, required: true, maxlength: 512, immutable: true },
    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
      immutable: true,
    },
    statusCode: { type: Number, required: true, min: 100, max: 599, immutable: true },
    outcome: { type: String, enum: ['success', 'failure'], required: true, immutable: true },
    correlationId: { type: String, required: true, maxlength: 100, immutable: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

auditLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: AUDIT_RETENTION_SECONDS });
auditLogSchema.index({ actor: 1, createdAt: -1 });
auditLogSchema.index({ resource: 1, createdAt: -1 });
auditLogSchema.index({ outcome: 1, createdAt: -1 });

export const AuditLog =
  mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema);
