import mongoose from 'mongoose';
import { logger } from '../../utils/logger.js';
import { AuditLog } from './audit.model.js';

const mutatingMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const pendingWrites = new Set();

function getResource(request) {
  return request.path.slice(0, 512);
}

function getResourceId(request) {
  const value = Object.values(request.params || {}).find((item) =>
    mongoose.isValidObjectId(item),
  );
  return value || null;
}

function recordAuthenticatedWrite(request, response) {
  if (!request.user || !mutatingMethods.has(request.method)) return;

  const statusCode = response.statusCode;
  const write = AuditLog.create({
    actor: request.user._id,
    actorRole: request.user.role,
    method: request.method,
    resource: getResource(request),
    resourceId: getResourceId(request),
    statusCode,
    outcome: statusCode < 400 ? 'success' : 'failure',
    correlationId: String(request.correlationId).slice(0, 100),
  });
  pendingWrites.add(write);
  write
    .catch((error) => {
      logger.error(
        { err: error, correlationId: request.correlationId },
        'Failed to persist audit event',
      );
    })
    .finally(() => pendingWrites.delete(write));
}

export function auditRequest(request, response, next) {
  response.once('finish', () => recordAuthenticatedWrite(request, response));
  next();
}

export async function flushAuditEvents() {
  while (pendingWrites.size) {
    await Promise.all(
      [...pendingWrites].map((write) => write.catch(() => undefined)),
    );
  }
}
