import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    previousStatus: { type: String, enum: ['submitted', 'under_review'], required: true },
    nextStatus: { type: String, enum: ['under_review', 'accepted', 'rejected'], required: true },
    note: { type: String, trim: true, maxlength: 500, default: '' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reviewedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const applicationSchema = new mongoose.Schema(
  {
    applicationNumber: { type: String, required: true, unique: true, index: true },
    applicantName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
    phone: { type: String, trim: true, maxlength: 30, default: '' },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    academicYear: { type: String, required: true, match: /^\d{4}-\d{4}$/ },
    status: {
      type: String,
      enum: ['submitted', 'under_review', 'accepted', 'rejected'],
      default: 'submitted',
      index: true,
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reviewHistory: { type: [reviewSchema], default: [] },
  },
  { timestamps: true },
);
applicationSchema.index({ email: 1, course: 1, academicYear: 1 }, { unique: true });

export const AdmissionApplication =
  mongoose.models.AdmissionApplication || mongoose.model('AdmissionApplication', applicationSchema);
