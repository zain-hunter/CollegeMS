import mongoose from 'mongoose';

const employeeProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    employeeNumber: { type: String, required: true, uppercase: true, trim: true, maxlength: 32, unique: true },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null, index: true },
    jobTitle: { type: String, required: true, trim: true, maxlength: 120 },
    startDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    status: { type: String, enum: ['active', 'inactive', 'terminated'], default: 'active', index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

const leaveReviewSchema = new mongoose.Schema(
  {
    previousStatus: { type: String, enum: ['pending'], required: true },
    nextStatus: { type: String, enum: ['approved', 'rejected'], required: true },
    reason: { type: String, required: true, trim: true, maxlength: 500 },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reviewedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const leaveRequestSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'EmployeeProfile', required: true, index: true },
    leaveType: { type: String, enum: ['annual', 'personal', 'unpaid', 'other'], required: true },
    startDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    endDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    reason: { type: String, required: true, trim: true, maxlength: 500 },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
    reviewHistory: { type: [leaveReviewSchema], default: [] },
  },
  { timestamps: true },
);
leaveRequestSchema.index({ employee: 1, status: 1, startDate: 1, endDate: 1 });

export const EmployeeProfile =
  mongoose.models.EmployeeProfile || mongoose.model('EmployeeProfile', employeeProfileSchema);
export const LeaveRequest =
  mongoose.models.LeaveRequest || mongoose.model('LeaveRequest', leaveRequestSchema);
