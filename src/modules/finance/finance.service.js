import mongoose from 'mongoose';
import { AppError } from '../../utils/errors.js';
import { ClassSection, Course, Department, Enrollment } from '../academic/academic.model.js';
import { User } from '../users/user.model.js';
import { FeeStructure, Invoice } from './finance.model.js';

const financeManagers = ['admin', 'principal', 'vice_principal', 'accountant'];

function forbidden() {
  throw new AppError('You do not have permission to access this financial record', 403);
}

function idOf(value) {
  return value?._id || value;
}

function ensureInvoiceRead(user, invoice) {
  if (financeManagers.includes(user.role)) return;
  if (user.role === 'student' && String(idOf(invoice.student)) === String(user._id)) return;
  if (user.role === 'hod' && String(invoice.department) === String(user.department)) return;
  forbidden();
}

function decorateInvoice(invoice) {
  const balanceMinor = invoice.amountMinor - invoice.paidAmountMinor;
  return {
    ...invoice,
    balanceMinor,
    status: balanceMinor === 0 ? 'paid' : invoice.paidAmountMinor > 0 ? 'partially_paid' : 'unpaid',
  };
}

function objectId(value) {
  return new mongoose.Types.ObjectId(value);
}

export async function listFeeStructures(user, query) {
  const filter = {};
  if (query.departmentId) filter.department = query.departmentId;
  if (query.status) filter.status = query.status;
  if (user.role === 'hod') filter.department = user.department;
  const [items, total] = await Promise.all([
    FeeStructure.find(filter)
      .sort({ academicYear: -1, term: 1, code: 1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .populate('department', 'name code')
      .lean(),
    FeeStructure.countDocuments(filter),
  ]);
  return {
    items,
    pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) },
  };
}

export async function createFeeStructure(input, user) {
  const department = await Department.findById(input.departmentId).select('status').lean();
  if (!department) throw new AppError('Department not found', 404);
  if (department.status !== 'active') throw new AppError('Cannot add fees to an inactive department', 409);
  const { departmentId, ...feeFields } = input;
  return FeeStructure.create({
    ...feeFields,
    department: departmentId,
    createdBy: user._id,
  });
}

export async function updateFeeStructureStatus(id, status) {
  if (status === 'active') {
    const feeStructure = await FeeStructure.findById(id).select('department').lean();
    if (!feeStructure) throw new AppError('Fee structure not found', 404);
    const department = await Department.findById(feeStructure.department).select('status').lean();
    if (!department || department.status !== 'active') {
      throw new AppError('Cannot activate fees for an inactive department', 409);
    }
  }
  const feeStructure = await FeeStructure.findByIdAndUpdate(
    id,
    { $set: { status } },
    { returnDocument: 'after', runValidators: true },
  );
  if (!feeStructure) throw new AppError('Fee structure not found', 404);
  return feeStructure;
}

export async function createInvoice(input, user) {
  const [feeStructure, student, classSection] = await Promise.all([
    FeeStructure.findById(input.feeStructureId).lean(),
    User.findById(input.studentId).select('role status').lean(),
    ClassSection.findById(input.classSectionId).lean(),
  ]);
  if (!feeStructure || feeStructure.status !== 'active') {
    throw new AppError('Active fee structure not found', 404);
  }
  if (!student || student.role !== 'student') throw new AppError('Student account not found', 404);
  if (student.status !== 'active') throw new AppError('Student account is not active', 409);
  if (!classSection || classSection.status !== 'active') {
    throw new AppError('Active class section not found', 404);
  }

  const course = await Course.findById(classSection.course).select('department').lean();
  if (
    !course ||
    String(course.department) !== String(feeStructure.department) ||
    classSection.academicYear !== feeStructure.academicYear ||
    classSection.term !== feeStructure.term
  ) {
    throw new AppError('Fee structure does not apply to this class section', 422);
  }
  if (!await Enrollment.exists({
    student: student._id,
    classSection: classSection._id,
    status: 'active',
  })) {
    throw new AppError('Student is not actively enrolled in this class section', 409);
  }

  const invoiceId = new mongoose.Types.ObjectId();
  const invoice = await Invoice.create({
    _id: invoiceId,
    invoiceNumber: `INV-${new Date().getFullYear()}-${invoiceId.toString().toUpperCase()}`,
    feeStructure: feeStructure._id,
    student: student._id,
    classSection: classSection._id,
    department: feeStructure.department,
    amountMinor: feeStructure.amountMinor,
    currency: feeStructure.currency,
    dueDate: new Date(`${input.dueDate}T00:00:00.000Z`),
    issuedBy: user._id,
  });
  return getInvoice(invoice._id, user);
}

export async function listInvoices(user, query) {
  const filter = {};
  if (query.departmentId) filter.department = query.departmentId;
  if (query.feeStructureId) filter.feeStructure = query.feeStructureId;
  if (query.classSectionId) filter.classSection = query.classSectionId;
  if (query.studentId) filter.student = query.studentId;
  if (user.role === 'student') filter.student = user._id;
  if (user.role === 'hod') filter.department = user.department;
  const [items, total] = await Promise.all([
    Invoice.find(filter)
      .sort({ dueDate: 1, createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .populate('student', 'name email role')
      .populate('feeStructure', 'name code')
      .populate('classSection', 'name academicYear term')
      .populate('payments.reviewedBy', 'name email role')
      .lean(),
    Invoice.countDocuments(filter),
  ]);
  return {
    items: items.map(decorateInvoice),
    pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) },
  };
}

export async function getInvoice(id, user) {
  const invoice = await Invoice.findById(id)
    .populate('student', 'name email role')
    .populate('feeStructure', 'name code')
    .populate('classSection', 'name academicYear term')
    .populate('payments.reviewedBy', 'name email role')
    .lean();
  if (!invoice) throw new AppError('Invoice not found', 404);
  if (user.role === 'student' && String(idOf(invoice.student)) !== String(user._id)) {
    throw new AppError('Invoice not found', 404);
  }
  ensureInvoiceRead(user, invoice);
  return decorateInvoice(invoice);
}

export async function submitPayment(invoiceId, input, user) {
  const payment = {
    amountMinor: input.amountMinor,
    method: input.method,
    reference: input.reference,
  };
  const invoice = await Invoice.findOneAndUpdate(
    {
      _id: invoiceId,
      student: user._id,
      $expr: {
        $lte: [
          { $add: ['$paidAmountMinor', '$pendingAmountMinor', input.amountMinor] },
          '$amountMinor',
        ],
      },
    },
    {
      $inc: { pendingAmountMinor: input.amountMinor },
      $push: { payments: payment },
    },
    { returnDocument: 'after', runValidators: true },
  );
  if (invoice) return getInvoice(invoice._id, user);

  const existing = await Invoice.findById(invoiceId).select('student').lean();
  if (!existing || String(existing.student) !== String(user._id)) {
    throw new AppError('Invoice not found', 404);
  }
  throw new AppError('Payment exceeds the remaining invoice balance', 409);
}

async function reviewPayment(invoiceId, paymentId, user, status, reason = '') {
  const invoice = await Invoice.findById(invoiceId).select('payments').lean();
  if (!invoice) throw new AppError('Invoice not found', 404);
  const payment = invoice.payments.find((entry) => String(entry._id) === String(paymentId));
  if (!payment) throw new AppError('Payment not found', 404);
  if (payment.status !== 'pending') throw new AppError('Only pending payments can be reviewed', 409);

  const update = {
    $set: {
      'payments.$.status': status,
      'payments.$.reviewedBy': user._id,
      'payments.$.reviewedAt': new Date(),
      'payments.$.rejectionReason': reason,
    },
    $inc: {
      pendingAmountMinor: -payment.amountMinor,
      ...(status === 'verified' ? { paidAmountMinor: payment.amountMinor } : {}),
    },
  };
  const updated = await Invoice.findOneAndUpdate(
    {
      _id: invoiceId,
      payments: { $elemMatch: { _id: paymentId, status: 'pending' } },
    },
    update,
    { returnDocument: 'after' },
  );
  if (!updated) throw new AppError('Payment has already been reviewed', 409);
  return getInvoice(updated._id, user);
}

export async function verifyPayment(invoiceId, paymentId, user) {
  return reviewPayment(invoiceId, paymentId, user, 'verified');
}

export async function rejectPayment(invoiceId, paymentId, reason, user) {
  return reviewPayment(invoiceId, paymentId, user, 'rejected', reason);
}

export async function listPayments(user, query) {
  const match = {};
  if (query.departmentId) match.department = objectId(query.departmentId);
  if (query.invoiceId) match._id = objectId(query.invoiceId);
  if (query.studentId) match.student = objectId(query.studentId);
  if (user.role === 'student') match.student = user._id;
  if (user.role === 'hod') match.department = user.department;

  const [result = { items: [], metadata: [] }] = await Invoice.aggregate([
    { $match: match },
    { $unwind: '$payments' },
    ...(query.status ? [{ $match: { 'payments.status': query.status } }] : []),
    {
      $facet: {
        items: [
          { $sort: { 'payments.submittedAt': -1 } },
          { $skip: (query.page - 1) * query.limit },
          { $limit: query.limit },
          {
            $project: {
              _id: '$payments._id',
              invoiceId: '$_id',
              invoiceNumber: 1,
              studentId: '$student',
              amountMinor: '$payments.amountMinor',
              currency: 1,
              method: '$payments.method',
              reference: '$payments.reference',
              status: '$payments.status',
              submittedAt: '$payments.submittedAt',
              reviewedBy: '$payments.reviewedBy',
              reviewedAt: '$payments.reviewedAt',
              rejectionReason: '$payments.rejectionReason',
            },
          },
        ],
        metadata: [{ $count: 'total' }],
      },
    },
  ]);
  const total = result.metadata[0]?.total || 0;
  return {
    items: result.items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      pages: Math.ceil(total / query.limit),
    },
  };
}
