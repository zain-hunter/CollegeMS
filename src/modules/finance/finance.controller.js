import mongoose from 'mongoose';
import { AppError } from '../../utils/errors.js';
import * as service from './finance.service.js';
import {
  createFeeStructureSchema,
  createInvoiceSchema,
  feeStructureListQuerySchema,
  invoiceListQuerySchema,
  paymentListQuerySchema,
  rejectPaymentSchema,
  submitPaymentSchema,
  updateFeeStructureSchema,
} from './finance.validators.js';

function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new AppError(
      'Validation failed',
      422,
      result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    );
  }
  return result.data;
}

function parseId(value) {
  if (!mongoose.isValidObjectId(value)) throw new AppError('Invalid record ID', 400);
  return value;
}

function sendList(res, data) {
  res.json({ success: true, message: 'Request successful', data });
}

export async function listFeeStructures(req, res) {
  sendList(res, await service.listFeeStructures(req.user, parse(feeStructureListQuerySchema, req.query)));
}

export async function createFeeStructure(req, res) {
  const feeStructure = await service.createFeeStructure(
    parse(createFeeStructureSchema, req.body),
    req.user,
  );
  res.status(201).json({ success: true, message: 'Fee structure created', data: { feeStructure } });
}

export async function updateFeeStructure(req, res) {
  const { status } = parse(updateFeeStructureSchema, req.body);
  const feeStructure = await service.updateFeeStructureStatus(parseId(req.params.id), status);
  sendList(res, { feeStructure });
}

export async function listInvoices(req, res) {
  sendList(res, await service.listInvoices(req.user, parse(invoiceListQuerySchema, req.query)));
}

export async function createInvoice(req, res) {
  const invoice = await service.createInvoice(parse(createInvoiceSchema, req.body), req.user);
  res.status(201).json({ success: true, message: 'Invoice issued', data: { invoice } });
}

export async function getInvoice(req, res) {
  const invoice = await service.getInvoice(parseId(req.params.id), req.user);
  sendList(res, { invoice });
}

export async function submitPayment(req, res) {
  const invoice = await service.submitPayment(
    parseId(req.params.invoiceId),
    parse(submitPaymentSchema, req.body),
    req.user,
  );
  res.status(201).json({ success: true, message: 'Payment submitted for review', data: { invoice } });
}

export async function listPayments(req, res) {
  sendList(res, await service.listPayments(req.user, parse(paymentListQuerySchema, req.query)));
}

export async function verifyPayment(req, res) {
  const invoice = await service.verifyPayment(
    parseId(req.params.invoiceId),
    parseId(req.params.paymentId),
    req.user,
  );
  sendList(res, { invoice });
}

export async function rejectPayment(req, res) {
  const { reason } = parse(rejectPaymentSchema, req.body);
  const invoice = await service.rejectPayment(
    parseId(req.params.invoiceId),
    parseId(req.params.paymentId),
    reason,
    req.user,
  );
  sendList(res, { invoice });
}
