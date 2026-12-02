import mongoose from 'mongoose';

const feeStructureSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    code: { type: String, required: true, uppercase: true, trim: true, maxlength: 24 },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true, index: true },
    academicYear: { type: String, required: true, match: /^\d{4}-\d{4}$/ },
    term: { type: Number, required: true, min: 1, max: 4 },
    amountMinor: { type: Number, required: true, min: 1, max: 1000000000000 },
    currency: { type: String, required: true, uppercase: true, match: /^[A-Z]{3}$/ },
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);
feeStructureSchema.index(
  { department: 1, academicYear: 1, term: 1, code: 1 },
  { unique: true },
);

const paymentSchema = new mongoose.Schema(
  {
    amountMinor: { type: Number, required: true, min: 1 },
    method: { type: String, enum: ['cash', 'bank_transfer', 'mobile_money'], required: true },
    reference: { type: String, trim: true, maxlength: 120, default: '' },
    status: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending', index: true },
    submittedAt: { type: Date, default: Date.now },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    rejectionReason: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: false },
);

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: { type: String, required: true, unique: true, index: true },
    feeStructure: { type: mongoose.Schema.Types.ObjectId, ref: 'FeeStructure', required: true, index: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    classSection: { type: mongoose.Schema.Types.ObjectId, ref: 'ClassSection', required: true, index: true },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true, index: true },
    amountMinor: { type: Number, required: true, min: 1 },
    currency: { type: String, required: true, uppercase: true, match: /^[A-Z]{3}$/ },
    dueDate: { type: Date, required: true },
    issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    paidAmountMinor: { type: Number, required: true, min: 0, default: 0 },
    pendingAmountMinor: { type: Number, required: true, min: 0, default: 0 },
    payments: { type: [paymentSchema], default: [] },
  },
  { timestamps: true },
);
invoiceSchema.index({ feeStructure: 1, student: 1, classSection: 1 }, { unique: true });

export const FeeStructure =
  mongoose.models.FeeStructure || mongoose.model('FeeStructure', feeStructureSchema);
export const Invoice = mongoose.models.Invoice || mongoose.model('Invoice', invoiceSchema);
