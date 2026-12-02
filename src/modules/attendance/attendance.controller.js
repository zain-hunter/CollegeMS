import mongoose from 'mongoose';
import { AppError } from '../../utils/errors.js';
import * as service from './attendance.service.js';
import {
  attendanceListQuerySchema,
  correctAttendanceSchema,
  createAttendanceSessionSchema,
} from './attendance.validators.js';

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

export async function listSessions(req, res) {
  const data = await service.listAttendanceSessions(req.user, parse(attendanceListQuerySchema, req.query));
  res.json({ success: true, message: 'Request successful', data });
}

export async function createSession(req, res) {
  const session = await service.createAttendanceSession(
    parse(createAttendanceSessionSchema, req.body),
    req.user,
  );
  res.status(201).json({ success: true, message: 'Attendance marked', data: { session } });
}

export async function getSession(req, res) {
  const session = await service.getAttendanceSession(parseId(req.params.id), req.user);
  res.json({ success: true, message: 'Request successful', data: { session } });
}

export async function correctRecord(req, res) {
  const session = await service.correctAttendance(
    parseId(req.params.id),
    parseId(req.params.studentId),
    parse(correctAttendanceSchema, req.body),
    req.user,
  );
  res.json({ success: true, message: 'Attendance correction recorded', data: { session } });
}

export async function listMine(req, res) {
  const data = await service.listMyAttendance(req.user, parse(attendanceListQuerySchema, req.query));
  res.json({ success: true, message: 'Request successful', data });
}
