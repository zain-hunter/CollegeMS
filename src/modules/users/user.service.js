import mongoose from 'mongoose';
import { User } from './user.model.js';
import { AppError } from '../../utils/errors.js';
import { Session } from '../auth/session.model.js';

export async function createUser(input) {
  const user = new User({
    name: input.name,
    email: input.email,
    role: input.role,
    permissions: input.permissions,
    department: input.department ? new mongoose.Types.ObjectId(input.department) : null,
    status: input.status,
  });
  await user.setPassword(input.password);
  await user.save();
  return user;
}

export async function createInitialAdmin(input) {
  if (await User.exists({ role: 'admin' })) {
    throw new AppError('An administrator already exists; initial setup is disabled', 409);
  }
  if (await User.exists({ email: input.email })) {
    throw new AppError('A user with this email already exists', 409);
  }

  return createUser({
    ...input,
    role: 'admin',
    permissions: ['users:create', 'users:update'],
    status: 'active',
  });
}

export async function listUsers({ page = 1, limit = 20, role, status, department }) {
  const filter = {};
  if (role) filter.role = role;
  if (status) filter.status = status;
  if (department) filter.department = department;

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function getUser(id) {
  const user = await User.findById(id).lean();
  if (!user) throw new AppError('User not found', 404);
  return user;
}

export async function updateUser(id, input) {
  const allowed = {};
  for (const field of ['name', 'role', 'permissions', 'department', 'status']) {
    if (input[field] !== undefined) {
      allowed[field] =
        field === 'department' && input[field]
          ? new mongoose.Types.ObjectId(input[field])
          : input[field];
    }
  }
  const user = await User.findByIdAndUpdate(id, { $set: allowed }, {
    new: true,
    runValidators: true,
  });
  if (!user) throw new AppError('User not found', 404);
  if (input.status && input.status !== 'active') {
    await Session.updateMany(
      { user: user._id, revokedAt: null },
      { $set: { revokedAt: new Date(), revokedReason: 'account_status_changed' } },
    );
  }
  return user;
}
