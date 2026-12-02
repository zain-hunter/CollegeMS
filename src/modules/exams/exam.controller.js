import mongoose from 'mongoose';
import { AppError } from '../../utils/errors.js';
import * as service from './exam.service.js';
import { createExamSchema, examListQuerySchema, markStudentSchema } from './exam.validators.js';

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

export async function listExams(req, res) {
  const data = await service.listExams(req.user, parse(examListQuerySchema, req.query));
  res.json({ success: true, message: 'Request successful', data });
}

export async function createExam(req, res) {
  const exam = await service.createExam(parse(createExamSchema, req.body), req.user);
  res.status(201).json({ success: true, message: 'Examination created', data: { exam } });
}

export async function openExam(req, res) {
  const exam = await service.changeExamState(parseId(req.params.id), 'open', req.user);
  res.json({ success: true, message: 'Examination opened for marking', data: { exam } });
}

export async function publishExam(req, res) {
  const exam = await service.changeExamState(parseId(req.params.id), 'publish', req.user);
  res.json({ success: true, message: 'Examination results published', data: { exam } });
}

export async function upsertMark(req, res) {
  const mark = await service.upsertStudentMark(
    parseId(req.params.id),
    parseId(req.params.studentId),
    parse(markStudentSchema, req.body),
    req.user,
  );
  res.json({ success: true, message: 'Student marks saved', data: { mark } });
}

export async function listMarks(req, res) {
  const marks = await service.listExamMarks(parseId(req.params.id), req.user);
  res.json({ success: true, message: 'Request successful', data: { items: marks } });
}

export async function listMyResults(req, res) {
  const data = await service.listMyResults(req.user, parse(examListQuerySchema, req.query));
  res.json({ success: true, message: 'Request successful', data });
}
