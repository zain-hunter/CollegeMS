import { AppError } from '../../utils/errors.js';
import { AuditLog } from './audit.model.js';

export async function listAuditLogs(query) {
  const filter = {};
  if (query.actorId) filter.actor = query.actorId;
  if (query.method) filter.method = query.method;
  if (query.resource) filter.resource = query.resource;
  if (query.statusCode) filter.statusCode = query.statusCode;
  if (query.outcome) filter.outcome = query.outcome;
  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) filter.createdAt.$gte = new Date(query.from);
    if (query.to) filter.createdAt.$lte = new Date(query.to);
  }

  const [items, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .lean(),
    AuditLog.countDocuments(filter),
  ]);
  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      pages: Math.ceil(total / query.limit),
    },
  };
}

export async function getAuditLog(id) {
  const auditLog = await AuditLog.findById(id).lean();
  if (!auditLog) throw new AppError('Audit event not found', 404);
  return auditLog;
}
