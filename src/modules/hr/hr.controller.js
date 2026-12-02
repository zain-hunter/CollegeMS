import mongoose from 'mongoose';
import { AppError } from '../../utils/errors.js';
import * as service from './hr.service.js';
import {
  createEmployeeProfileSchema,
  createLeaveRequestSchema,
  employeeListQuerySchema,
  leaveListQuerySchema,
  reviewLeaveRequestSchema,
  updateEmployeeProfileSchema,
} from './hr.validators.js';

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

export async function listEmployees(req, res) {
  sendList(res, await service.listEmployeeProfiles(parse(employeeListQuerySchema, req.query)));
}

export async function createEmployee(req, res) {
  const employee = await service.createEmployeeProfile(
    parse(createEmployeeProfileSchema, req.body),
    req.user,
  );
  res.status(201).json({ success: true, message: 'Employee profile created', data: { employee } });
}

export async function getEmployee(req, res) {
  const employee = await service.getEmployeeProfile(parseId(req.params.id));
  sendList(res, { employee });
}

export async function getMyEmployee(req, res) {
  const employee = await service.getMyEmployeeProfile(req.user);
  sendList(res, { employee });
}

export async function updateEmployee(req, res) {
  const employee = await service.updateEmployeeProfile(
    parseId(req.params.id),
    parse(updateEmployeeProfileSchema, req.body),
    req.user,
  );
  sendList(res, { employee });
}

export async function listLeaveRequests(req, res) {
  sendList(res, await service.listLeaveRequests(req.user, parse(leaveListQuerySchema, req.query)));
}

export async function createLeaveRequest(req, res) {
  const leaveRequest = await service.createLeaveRequest(
    parse(createLeaveRequestSchema, req.body),
    req.user,
  );
  res.status(201).json({
    success: true,
    message: 'Leave request submitted',
    data: { leaveRequest },
  });
}

export async function getLeaveRequest(req, res) {
  const leaveRequest = await service.getLeaveRequest(parseId(req.params.id), req.user);
  sendList(res, { leaveRequest });
}

export async function reviewLeaveRequest(req, res) {
  const leaveRequest = await service.reviewLeaveRequest(
    parseId(req.params.id),
    parse(reviewLeaveRequestSchema, req.body),
    req.user,
  );
  sendList(res, { leaveRequest });
}
