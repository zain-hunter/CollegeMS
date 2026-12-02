import mongoose from 'mongoose';
import { AppError } from '../../utils/errors.js';
import * as service from './admission.service.js';
import {
  applicationListQuerySchema,
  createApplicationSchema,
  reviewApplicationSchema,
} from './admission.validators.js';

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

export async function listApplications(req, res) {
  const data = await service.listApplications(parse(applicationListQuerySchema, req.query));
  res.json({ success: true, message: 'Request successful', data });
}

export async function createApplication(req, res) {
  const application = await service.createApplication(
    parse(createApplicationSchema, req.body),
    req.user,
  );
  res.status(201).json({
    success: true,
    message: 'Admission application created',
    data: { application },
  });
}

export async function getApplication(req, res) {
  const application = await service.getApplication(parseId(req.params.id));
  res.json({ success: true, message: 'Request successful', data: { application } });
}

export async function reviewApplication(req, res) {
  const application = await service.reviewApplication(
    parseId(req.params.id),
    parse(reviewApplicationSchema, req.body),
    req.user,
  );
  res.json({ success: true, message: 'Admission application reviewed', data: { application } });
}
