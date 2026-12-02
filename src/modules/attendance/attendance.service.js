import mongoose from 'mongoose';
import { AppError } from '../../utils/errors.js';
import { ClassSection, Course, Enrollment, TeachingAssignment } from '../academic/academic.model.js';
import { AttendanceSession } from './attendance.model.js';

const broadReadRoles = ['admin', 'principal', 'vice_principal'];

function forbidden() {
  throw new AppError('You do not have permission to access this attendance record', 403);
}

async function getClassSection(classSectionId) {
  const classSection = await ClassSection.findById(classSectionId).lean();
  if (!classSection) throw new AppError('Class section not found', 404);
  return classSection;
}

async function ensureTeacherAssigned(user, classSectionId) {
  if (user.role !== 'teacher') forbidden();
  if (!await TeachingAssignment.exists({ teacher: user._id, classSection: classSectionId })) forbidden();
}

async function ensureCanReadSession(user, session) {
  if (broadReadRoles.includes(user.role)) return;
  const classSectionId = session.classSection?._id || session.classSection;
  if (user.role === 'teacher') {
    return ensureTeacherAssigned(user, classSectionId);
  }
  if (user.role === 'hod') {
    const classSection = await getClassSection(classSectionId);
    const course = await Course.findById(classSection.course).select('department').lean();
    if (course && user.department && String(course.department) === String(user.department)) return;
  }
  forbidden();
}

async function paginatedSessions(filter, page, limit) {
  const [items, total] = await Promise.all([
    AttendanceSession.find(filter)
      .sort({ date: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate({
        path: 'classSection',
        select: 'name academicYear term course',
        populate: { path: 'course', select: 'code name department' },
      })
      .lean(),
    AttendanceSession.countDocuments(filter),
  ]);
  return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function listAttendanceSessions(user, query) {
  const filter = {};
  if (query.classSectionId) filter.classSection = query.classSectionId;
  if (query.from || query.to) {
    filter.date = {};
    if (query.from) filter.date.$gte = query.from;
    if (query.to) filter.date.$lte = query.to;
  }
  if (user.role === 'teacher') {
    const assigned = await TeachingAssignment.distinct('classSection', { teacher: user._id });
    filter.classSection = { ...(filter.classSection ? { $eq: filter.classSection } : {}), $in: assigned };
  } else if (user.role === 'hod') {
    const courseIds = await Course.distinct('_id', { department: user.department });
    const classIds = await ClassSection.distinct('_id', { course: { $in: courseIds } });
    filter.classSection = { ...(filter.classSection ? { $eq: filter.classSection } : {}), $in: classIds };
  }
  return paginatedSessions(filter, query.page, query.limit);
}

export async function createAttendanceSession(input, user) {
  const date = input.date;
  if (date > new Date().toISOString().slice(0, 10)) {
    throw new AppError('Attendance cannot be marked for a future date', 422);
  }
  const classSection = await getClassSection(input.classSectionId);
  if (classSection.status !== 'active') throw new AppError('Cannot mark attendance for an inactive class', 409);
  await ensureTeacherAssigned(user, classSection._id);

  const enrolledStudents = await Enrollment.distinct('student', {
    classSection: classSection._id,
    status: 'active',
  });
  const requestedStudents = input.records.map((record) => record.studentId);
  if (new Set(requestedStudents).size !== requestedStudents.length) {
    throw new AppError('Each student may appear only once in an attendance session', 422);
  }
  const expected = new Set(enrolledStudents.map(String));
  const provided = new Set(requestedStudents.map(String));
  if (expected.size !== provided.size || [...expected].some((studentId) => !provided.has(studentId))) {
    throw new AppError('Attendance must include every active student enrolled in the class exactly once', 422);
  }

  const records = input.records.map((record) => ({
    student: record.studentId,
    status: record.status,
    remarks: record.remarks,
    updatedBy: user._id,
  }));
  return AttendanceSession.create({
    classSection: classSection._id,
    date,
    markedBy: user._id,
    records,
  });
}

export async function getAttendanceSession(id, user) {
  const session = await AttendanceSession.findById(id)
    .populate({ path: 'classSection', select: 'name academicYear term course', populate: { path: 'course', select: 'code name department' } })
    .populate('records.student', 'name email role')
    .populate('records.updatedBy', 'name email role')
    .populate('records.corrections.changedBy', 'name email role')
    .lean();
  if (!session) throw new AppError('Attendance session not found', 404);
  await ensureCanReadSession(user, session);
  return session;
}

export async function correctAttendance(id, studentId, input, user) {
  const session = await AttendanceSession.findById(id);
  if (!session) throw new AppError('Attendance session not found', 404);
  await ensureTeacherAssigned(user, session.classSection);
  const record = session.records.find((entry) => String(entry.student) === String(studentId));
  if (!record) throw new AppError('Student is not part of this attendance session', 404);
  if (record.status === input.status && (input.remarks === undefined || record.remarks === input.remarks)) {
    throw new AppError('Attendance record is unchanged', 409);
  }

  const nextRemarks = input.remarks === undefined ? record.remarks : input.remarks;
  record.corrections.push({
    previousStatus: record.status,
    nextStatus: input.status,
    previousRemarks: record.remarks,
    nextRemarks,
    reason: input.reason,
    changedBy: user._id,
    changedAt: new Date(),
  });
  record.status = input.status;
  record.remarks = nextRemarks;
  record.updatedAt = new Date();
  record.updatedBy = user._id;
  await session.save();
  return session;
}

export async function listMyAttendance(user, query) {
  const enrollmentIds = await Enrollment.distinct('classSection', { student: user._id });
  const filter = {
    classSection: { $in: enrollmentIds },
    'records.student': new mongoose.Types.ObjectId(user._id),
  };
  if (query.classSectionId) {
    filter.classSection = { $in: enrollmentIds, $eq: new mongoose.Types.ObjectId(query.classSectionId) };
  }
  if (query.from || query.to) {
    filter.date = {};
    if (query.from) filter.date.$gte = query.from;
    if (query.to) filter.date.$lte = query.to;
  }
  const result = await paginatedSessions(filter, query.page, query.limit);
  result.items = result.items.map((session) => ({
    ...session,
    records: session.records.filter((record) => String(record.student) === String(user._id)),
  }));
  return result;
}
