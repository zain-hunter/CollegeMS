import mongoose from 'mongoose';
import { AppError } from '../../utils/errors.js';
import * as service from './notification.service.js';
import {
  createNotificationSchema,
  notificationListQuerySchema,
  updateNotificationSchema,
} from './notification.validators.js';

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
  if (!mongoose.isValidObjectId(value)) throw new AppError('Invalid notification ID', 400);
  return value;
}

export async function listNotifications(req, res) {
  const data = await service.listNotifications(req.user, parse(notificationListQuerySchema, req.query));
  res.json({ success: true, message: 'Request successful', data });
}

export async function getUnreadCount(req, res) {
  const data = await service.getUnreadCount(req.user);
  res.json({ success: true, message: 'Request successful', data });
}

export async function createNotification(req, res) {
  const result = await service.createNotification(parse(createNotificationSchema, req.body), req.user);
  res.status(201).json({
    success: true,
    message: 'Notifications created',
    data: result,
  });
}

export async function updateNotification(req, res) {
  const { isRead } = parse(updateNotificationSchema, req.body);
  const notification = await service.updateNotification(parseId(req.params.id), isRead, req.user);
  res.json({ success: true, message: 'Notification updated', data: { notification } });
}

export async function markAllNotificationsRead(req, res) {
  const result = await service.markAllNotificationsRead(req.user);
  res.json({ success: true, message: 'Notifications marked as read', data: result });
}
