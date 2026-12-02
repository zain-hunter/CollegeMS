import { AppError } from '../../utils/errors.js';
import { Department } from '../academic/academic.model.js';
import { User } from '../users/user.model.js';
import { Notification } from './notification.model.js';

const MAX_NOTIFICATION_RECIPIENTS = 5000;
const notificationSenders = ['admin', 'principal', 'vice_principal', 'hod'];

function isSender(user) {
  return notificationSenders.includes(user.role);
}

function pageResult(items, total, unreadCount, query) {
  return {
    items,
    unreadCount,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      pages: Math.ceil(total / query.limit),
    },
  };
}

export async function listNotifications(user, query) {
  const filter = { recipient: user._id };
  if (query.status === 'read') filter.readAt = { $ne: null };
  if (query.status === 'unread') filter.readAt = null;
  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .populate('createdBy', 'name role')
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipient: user._id, readAt: null }),
  ]);
  return pageResult(items, total, unreadCount, query);
}

export async function getUnreadCount(user) {
  const unreadCount = await Notification.countDocuments({ recipient: user._id, readAt: null });
  return { unreadCount };
}

async function getTargetRecipients(input, user) {
  if (user.role === 'hod') {
    if (!user.department) throw new AppError('HOD department is not configured', 403);
    if (input.departmentId && String(input.departmentId) !== String(user.department)) {
      throw new AppError('HODs can only target their assigned department', 403);
    }
    if (input.allActiveUsers) throw new AppError('HODs cannot notify all active users', 403);
  } else if (input.allActiveUsers && user.role !== 'admin') {
    throw new AppError('Only administrators can notify all active users', 403);
  }

  if (input.recipientUserId) {
    const recipient = await User.findOne({
      _id: input.recipientUserId,
      status: 'active',
    }).select('_id department').lean();
    if (!recipient) throw new AppError('Active notification recipient not found', 404);
    if (
      user.role === 'hod' &&
      String(recipient.department) !== String(user.department)
    ) {
      throw new AppError('HODs can only notify users in their assigned department', 403);
    }
    return [recipient];
  }

  if (input.departmentId && user.role !== 'hod') {
    const departmentExists = await Department.exists({
      _id: input.departmentId,
      status: 'active',
    });
    if (!departmentExists) throw new AppError('Active department not found', 404);
  }

  const filter = { status: 'active' };
  if (input.audienceRole) filter.role = input.audienceRole;
  const departmentId = user.role === 'hod' ? user.department : input.departmentId;
  if (departmentId) filter.department = departmentId;
  const recipients = await User.find(filter)
    .select('_id')
    .limit(MAX_NOTIFICATION_RECIPIENTS + 1)
    .lean();
  if (recipients.length > MAX_NOTIFICATION_RECIPIENTS) {
    throw new AppError(
      `Notification target exceeds the ${MAX_NOTIFICATION_RECIPIENTS} recipient limit`,
      422,
    );
  }
  if (!recipients.length) throw new AppError('No active users match the notification target', 422);
  return recipients;
}

export async function createNotification(input, user) {
  if (!isSender(user)) throw new AppError('You do not have permission to send notifications', 403);
  const recipients = await getTargetRecipients(input, user);
  const records = await Notification.insertMany(
    recipients.map(({ _id: recipient }) => ({
      recipient,
      title: input.title,
      body: input.body,
      category: input.category,
      createdBy: user._id,
    })),
  );
  return { createdCount: records.length };
}

export async function updateNotification(id, isRead, user) {
  const notification = await Notification.findOneAndUpdate(
    { _id: id, recipient: user._id },
    { $set: { readAt: isRead ? new Date() : null } },
    { returnDocument: 'after', runValidators: true },
  )
    .populate('createdBy', 'name role')
    .lean();
  if (!notification) throw new AppError('Notification not found', 404);
  return notification;
}

export async function markAllNotificationsRead(user) {
  const result = await Notification.updateMany(
    { recipient: user._id, readAt: null },
    { $set: { readAt: new Date() } },
  );
  return { updatedCount: result.modifiedCount };
}
