import { z } from 'zod';
import { ROLES } from '../../config/constants.js';

const objectId = z.string().regex(/^[0-9a-f]{24}$/i, 'Must be a valid ID');

export const notificationListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['read', 'unread']).optional(),
}).strict();

export const createNotificationSchema = z.object({
  title: z.string().trim().min(3).max(160),
  body: z.string().trim().min(3).max(4000),
  category: z.enum([
    'general', 'academic', 'attendance', 'finance', 'admissions', 'exams', 'campus', 'security',
  ]).optional().default('general'),
  recipientUserId: objectId.optional(),
  audienceRole: z.enum(ROLES).optional(),
  departmentId: objectId.optional(),
  allActiveUsers: z.boolean().optional().default(false),
}).strict().superRefine((value, context) => {
  const hasDirectRecipient = Boolean(value.recipientUserId);
  const hasGroupTarget = Boolean(value.audienceRole || value.departmentId);
  if (hasDirectRecipient && (hasGroupTarget || value.allActiveUsers)) {
    context.addIssue({
      code: 'custom',
      message: 'A direct recipient cannot be combined with a group or all-users target',
      path: ['recipientUserId'],
    });
  }
  if (value.allActiveUsers && hasGroupTarget) {
    context.addIssue({
      code: 'custom',
      message: 'All-users delivery cannot be combined with a role or department target',
      path: ['allActiveUsers'],
    });
  }
  if (!hasDirectRecipient && !hasGroupTarget && !value.allActiveUsers) {
    context.addIssue({
      code: 'custom',
      message: 'Choose a recipient, role, department, or all active users',
      path: ['recipientUserId'],
    });
  }
});

export const updateNotificationSchema = z.object({
  isRead: z.boolean(),
}).strict();
