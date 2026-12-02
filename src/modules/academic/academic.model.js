import mongoose from 'mongoose';

const departmentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    code: { type: String, required: true, uppercase: true, trim: true, maxlength: 12, unique: true },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
  },
  { timestamps: true },
);

const courseSchema = new mongoose.Schema(
  {
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true, index: true },
    code: { type: String, required: true, uppercase: true, trim: true, maxlength: 20 },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    credits: { type: Number, required: true, min: 1, max: 30 },
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
  },
  { timestamps: true },
);
courseSchema.index({ department: 1, code: 1 }, { unique: true });

const classSectionSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    academicYear: { type: String, required: true, match: /^\d{4}-\d{4}$/ },
    term: { type: Number, required: true, min: 1, max: 4 },
    capacity: { type: Number, min: 1, max: 1000, default: 100 },
    status: { type: String, enum: ['active', 'inactive', 'completed'], default: 'active', index: true },
  },
  { timestamps: true },
);
classSectionSchema.index(
  { course: 1, academicYear: 1, term: 1, name: 1 },
  { unique: true },
);

const enrollmentSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    classSection: { type: mongoose.Schema.Types.ObjectId, ref: 'ClassSection', required: true, index: true },
    status: { type: String, enum: ['active', 'withdrawn', 'completed'], default: 'active', index: true },
    enrolledAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);
enrollmentSchema.index({ student: 1, classSection: 1 }, { unique: true });

const teachingAssignmentSchema = new mongoose.Schema(
  {
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    classSection: { type: mongoose.Schema.Types.ObjectId, ref: 'ClassSection', required: true, index: true },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);
teachingAssignmentSchema.index({ teacher: 1, classSection: 1 }, { unique: true });

export const Department = mongoose.models.Department || mongoose.model('Department', departmentSchema);
export const Course = mongoose.models.Course || mongoose.model('Course', courseSchema);
export const ClassSection =
  mongoose.models.ClassSection || mongoose.model('ClassSection', classSectionSchema);
export const Enrollment = mongoose.models.Enrollment || mongoose.model('Enrollment', enrollmentSchema);
export const TeachingAssignment =
  mongoose.models.TeachingAssignment || mongoose.model('TeachingAssignment', teachingAssignmentSchema);
