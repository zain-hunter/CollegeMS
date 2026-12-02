import { AppError } from '../../utils/errors.js';
import { Department } from '../academic/academic.model.js';
import { User } from '../users/user.model.js';
import { EmployeeProfile, LeaveRequest } from './hr.model.js';

const hrManagers = ['admin', 'principal', 'vice_principal', 'hr_officer'];
function isHrManager(user) {
  return hrManagers.includes(user.role);
}

function forbidden() {
  throw new AppError('You do not have permission to access this HR record', 403);
}

function idOf(value) {
  return value?._id || value;
}

async function getActiveProfile(userId) {
  const profile = await EmployeeProfile.findOne({ user: userId, status: 'active' }).lean();
  if (!profile) throw new AppError('Active employee profile not found', 404);
  return profile;
}

function populateEmployee(query) {
  return query
    .populate('user', 'name email role status department')
    .populate('department', 'name code')
    .populate('createdBy', 'name email role')
    .populate('updatedBy', 'name email role');
}

export async function listEmployeeProfiles(query) {
  const filter = {};
  if (query.departmentId) filter.department = query.departmentId;
  if (query.status) filter.status = query.status;
  const [items, total] = await Promise.all([
    populateEmployee(
      EmployeeProfile.find(filter)
        .sort({ employeeNumber: 1 })
        .skip((query.page - 1) * query.limit)
        .limit(query.limit),
    ).lean(),
    EmployeeProfile.countDocuments(filter),
  ]);
  return {
    items,
    pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) },
  };
}

export async function createEmployeeProfile(input, user) {
  const employee = await User.findById(input.userId).select('role status').lean();
  if (!employee || employee.role === 'student') throw new AppError('Employee account not found', 404);
  if (employee.status !== 'active') throw new AppError('Employee account is not active', 409);
  if (input.departmentId && !await Department.exists({ _id: input.departmentId, status: 'active' })) {
    throw new AppError('Active department not found', 404);
  }
  const { userId, departmentId, ...profile } = input;
  const created = await EmployeeProfile.create({
    ...profile,
    user: userId,
    department: departmentId || null,
    createdBy: user._id,
    updatedBy: user._id,
  });
  return getEmployeeProfile(created._id);
}

export async function getEmployeeProfile(id) {
  const profile = await populateEmployee(EmployeeProfile.findById(id)).lean();
  if (!profile) throw new AppError('Employee profile not found', 404);
  return profile;
}

export async function getMyEmployeeProfile(user) {
  const profile = await EmployeeProfile.findOne({ user: user._id })
    .populate('user', 'name email role status department')
    .populate('department', 'name code')
    .lean();
  if (!profile) throw new AppError('Employee profile not found', 404);
  return profile;
}

export async function updateEmployeeProfile(id, input, user) {
  const existing = await EmployeeProfile.findById(id).select('user').lean();
  if (!existing) throw new AppError('Employee profile not found', 404);
  if (
    input.departmentId &&
    !await Department.exists({ _id: input.departmentId, status: 'active' })
  ) {
    throw new AppError('Active department not found', 404);
  }
  if (input.status && input.status !== 'active') {
    await User.updateOne(
      { _id: existing.user, status: 'active' },
      { $set: { status: 'inactive' } },
    );
  }
  const { departmentId, ...changes } = input;
  if (departmentId) changes.department = departmentId;
  changes.updatedBy = user._id;
  const profile = await EmployeeProfile.findByIdAndUpdate(
    id,
    { $set: changes },
    { returnDocument: 'after', runValidators: true },
  );
  if (!profile) throw new AppError('Employee profile not found', 404);
  return getEmployeeProfile(profile._id);
}

async function getReadableLeaveRequest(id, user) {
  const leaveRequest = await LeaveRequest.findById(id)
    .populate({
      path: 'employee',
      populate: [
        { path: 'user', select: 'name email role status' },
        { path: 'department', select: 'name code' },
      ],
    })
    .populate('reviewHistory.reviewedBy', 'name email role')
    .lean();
  if (!leaveRequest) throw new AppError('Leave request not found', 404);
  if (isHrManager(user)) return leaveRequest;
  const ownerId = leaveRequest.employee?.user?._id || leaveRequest.employee?.user;
  if (user.role !== 'student' && String(ownerId) === String(user._id)) return leaveRequest;
  throw new AppError('Leave request not found', 404);
}

export async function listLeaveRequests(user, query) {
  const filter = {};
  if (query.status) filter.status = query.status;
  if (isHrManager(user)) {
    if (query.employeeId) filter.employee = query.employeeId;
  } else {
    const profile = await EmployeeProfile.findOne({ user: user._id }).select('_id').lean();
    if (!profile) throw new AppError('Employee profile not found', 404);
    filter.employee = profile._id;
  }
  const [items, total] = await Promise.all([
    LeaveRequest.find(filter)
      .sort({ startDate: -1, createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .populate({
        path: 'employee',
        populate: [
          { path: 'user', select: 'name email role status' },
          { path: 'department', select: 'name code' },
        ],
      })
      .populate('reviewHistory.reviewedBy', 'name email role')
      .lean(),
    LeaveRequest.countDocuments(filter),
  ]);
  return {
    items,
    pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) },
  };
}

export async function createLeaveRequest(input, user) {
  const employee = await getActiveProfile(user._id);
  const overlapping = await LeaveRequest.exists({
    employee: employee._id,
    status: { $in: ['pending', 'approved'] },
    startDate: { $lte: input.endDate },
    endDate: { $gte: input.startDate },
  });
  if (overlapping) throw new AppError('Leave request overlaps an existing pending or approved request', 409);
  return LeaveRequest.create({
    ...input,
    employee: employee._id,
  });
}

export async function getLeaveRequest(id, user) {
  return getReadableLeaveRequest(id, user);
}

export async function reviewLeaveRequest(id, input, user) {
  const leaveRequest = await LeaveRequest.findOneAndUpdate(
    { _id: id, status: 'pending' },
    {
      $set: { status: input.status },
      $push: {
        reviewHistory: {
          previousStatus: 'pending',
          nextStatus: input.status,
          reason: input.reason,
          reviewedBy: user._id,
          reviewedAt: new Date(),
        },
      },
    },
    { returnDocument: 'after' },
  );
  if (!leaveRequest) {
    const exists = await LeaveRequest.exists({ _id: id });
    if (!exists) throw new AppError('Leave request not found', 404);
    throw new AppError('Only pending leave requests can be reviewed', 409);
  }
  return getReadableLeaveRequest(leaveRequest._id, user);
}

