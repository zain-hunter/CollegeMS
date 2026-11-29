import mongoose from 'mongoose';
import { AppError } from '../../utils/errors.js';
import { createUserSchema, updateUserSchema } from './user.validators.js';
import * as service from './user.service.js';

function parse(schema, body) {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new AppError(
      'Validation failed',
      422,
      result.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })),
    );
  }
  return result.data;
}

export async function create(req, res) {
  const input = parse(createUserSchema, req.body);
  const user = await service.createUser(input);
  res.status(201).json({ success: true, message: 'User created', data: { user } });
}

export async function list(req, res) {
  const page = Math.min(Math.max(Number(req.query.page) || 1, 1), 10000);
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
  const result = await service.listUsers({ page, limit, role: req.query.role, status: req.query.status, department: req.query.department });
  res.json({ success: true, message: 'Request successful', data: result });
}

export async function get(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError('Invalid user ID', 400);
  const user = await service.getUser(req.params.id);
  res.json({ success: true, message: 'Request successful', data: { user } });
}

export async function update(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError('Invalid user ID', 400);
  const input = parse(updateUserSchema, req.body);
  const user = await service.updateUser(req.params.id, input);
  res.json({ success: true, message: 'User updated', data: { user } });
}
