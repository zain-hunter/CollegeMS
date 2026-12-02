import mongoose from 'mongoose';

const examSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    classSection: { type: mongoose.Schema.Types.ObjectId, ref: 'ClassSection', required: true, index: true },
    roster: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    examDate: { type: Date, required: true },
    maxMarks: { type: Number, required: true, min: 1, max: 10000 },
    passMarks: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['draft', 'open', 'published'], default: 'draft', index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    publishedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    publishedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
examSchema.index({ classSection: 1, title: 1, examDate: 1 }, { unique: true });

const markCorrectionSchema = new mongoose.Schema(
  {
    previousMarks: { type: Number, required: true },
    nextMarks: { type: Number, required: true },
    previousRemarks: { type: String, trim: true, maxlength: 500, default: '' },
    nextRemarks: { type: String, trim: true, maxlength: 500, default: '' },
    reason: { type: String, required: true, trim: true, maxlength: 500 },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const examMarkSchema = new mongoose.Schema(
  {
    exam: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true, index: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    marks: { type: Number, required: true, min: 0 },
    remarks: { type: String, trim: true, maxlength: 500, default: '' },
    markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    corrections: { type: [markCorrectionSchema], default: [] },
  },
  { timestamps: true },
);
examMarkSchema.index({ exam: 1, student: 1 }, { unique: true });

export const Exam = mongoose.models.Exam || mongoose.model('Exam', examSchema);
export const ExamMark = mongoose.models.ExamMark || mongoose.model('ExamMark', examMarkSchema);
