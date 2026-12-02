import mongoose from 'mongoose';
import { AppError } from '../../utils/errors.js';
import { Course } from '../academic/academic.model.js';
import { AdmissionApplication } from './admission.model.js';

export async function listApplications(query) {
  const filter = {};
  if (query.courseId) filter.course = query.courseId;
  if (query.academicYear) filter.academicYear = query.academicYear;
  if (query.status) filter.status = query.status;
  const [items, total] = await Promise.all([
    AdmissionApplication.find(filter)
      .sort({ createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .populate('course', 'code name department')
      .populate('createdBy', 'name email role')
      .populate('reviewHistory.reviewedBy', 'name email role')
      .lean(),
    AdmissionApplication.countDocuments(filter),
  ]);
  return {
    items,
    pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) },
  };
}

export async function createApplication(input, user) {
  const course = await Course.findById(input.courseId).select('status').lean();
  if (!course || course.status !== 'active') throw new AppError('Active course not found', 404);
  const applicationId = new mongoose.Types.ObjectId();
  return AdmissionApplication.create({
    _id: applicationId,
    applicationNumber: `APP-${new Date().getFullYear()}-${applicationId.toString().toUpperCase()}`,
    applicantName: input.applicantName,
    email: input.email,
    phone: input.phone,
    course: input.courseId,
    academicYear: input.academicYear,
    createdBy: user._id,
  });
}

export async function getApplication(id) {
  const application = await AdmissionApplication.findById(id)
    .populate('course', 'code name department')
    .populate('createdBy', 'name email role')
    .populate('reviewHistory.reviewedBy', 'name email role')
    .lean();
  if (!application) throw new AppError('Admission application not found', 404);
  return application;
}

export async function reviewApplication(id, input, user) {
  const current = await AdmissionApplication.findById(id).select('status').lean();
  if (!current) throw new AppError('Admission application not found', 404);

  const allowedNextStatuses = {
    submitted: ['under_review'],
    under_review: ['accepted', 'rejected'],
  };
  if (!allowedNextStatuses[current.status]?.includes(input.status)) {
    throw new AppError('Invalid admission application status transition', 409);
  }

  const application = await AdmissionApplication.findOneAndUpdate(
    { _id: id, status: current.status },
    {
      $set: { status: input.status },
      $push: {
        reviewHistory: {
          previousStatus: current.status,
          nextStatus: input.status,
          note: input.note,
          reviewedBy: user._id,
          reviewedAt: new Date(),
        },
      },
    },
    { returnDocument: 'after' },
  );
  if (!application) throw new AppError('Application status changed; reload before reviewing', 409);
  return getApplication(application._id);
}
