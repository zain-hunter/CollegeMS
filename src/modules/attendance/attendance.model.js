import mongoose from 'mongoose';

const correctionSchema = new mongoose.Schema(
  {
    previousStatus: { type: String, enum: ['present', 'absent', 'late', 'excused'], required: true },
    nextStatus: { type: String, enum: ['present', 'absent', 'late', 'excused'], required: true },
    previousRemarks: { type: String, trim: true, maxlength: 300, default: '' },
    nextRemarks: { type: String, trim: true, maxlength: 300, default: '' },
    reason: { type: String, required: true, trim: true, maxlength: 500 },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const recordSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['present', 'absent', 'late', 'excused'], required: true },
    remarks: { type: String, trim: true, maxlength: 300, default: '' },
    corrections: { type: [correctionSchema], default: [] },
    updatedAt: { type: Date, default: Date.now },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { _id: false },
);

const attendanceSessionSchema = new mongoose.Schema(
  {
    classSection: { type: mongoose.Schema.Types.ObjectId, ref: 'ClassSection', required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    records: { type: [recordSchema], required: true, validate: [(records) => records.length > 0, 'At least one attendance record is required'] },
  },
  { timestamps: true },
);
attendanceSessionSchema.index({ classSection: 1, date: 1 }, { unique: true });

export const AttendanceSession =
  mongoose.models.AttendanceSession || mongoose.model('AttendanceSession', attendanceSessionSchema);
