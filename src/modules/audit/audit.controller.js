import mongoose from 'mongoose';
import { AppError } from '../../utils/errors.js';
import * as service from './audit.service.js';
import { auditLogListQuerySchema } from './audit.validators.js';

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
  if (!mongoose.isValidObjectId(value)) throw new AppError('Invalid audit event ID', 400);
  return value;
}

export async function listAuditLogs(request, response) {
  const data = await service.listAuditLogs(parse(auditLogListQuerySchema, request.query));
  response.json({ success: true, message: 'Request successful', data });
}

export async function getAuditLog(request, response) {
  const auditLog = await service.getAuditLog(parseId(request.params.id));
  response.json({ success: true, message: 'Request successful', data: { auditLog } });
}
