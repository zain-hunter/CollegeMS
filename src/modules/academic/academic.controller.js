import mongoose from 'mongoose';
import { AppError } from '../../utils/errors.js';
import * as service from './academic.service.js';
import {
  createClassSchema,
  createCourseSchema,
  createDepartmentSchema,
  createEnrollmentSchema,
  createTeachingAssignmentSchema,
  listQuerySchema,
  updateClassSchema,
  updateCourseSchema,
  updateDepartmentSchema,
  updateEnrollmentSchema,
} from './academic.validators.js';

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

export async function listDepartments(req, res) {
  sendList(res, await service.listDepartments(req.user, parse(listQuerySchema, req.query)));
}

export async function createDepartment(req, res) {
  const department = await service.createDepartment(parse(createDepartmentSchema, req.body));
  res.status(201).json({ success: true, message: 'Department created', data: { department } });
}

export async function getDepartment(req, res) {
  sendList(res, { department: await service.getDepartment(parseId(req.params.id), req.user) });
}

export async function updateDepartment(req, res) {
  const department = await service.updateDepartment(
    parseId(req.params.id),
    parse(updateDepartmentSchema, req.body),
  );
  sendList(res, { department });
}

export async function listCourses(req, res) {
  sendList(res, await service.listCourses(req.user, parse(listQuerySchema, req.query)));
}

export async function createCourse(req, res) {
  const course = await service.createCourse(parse(createCourseSchema, req.body), req.user);
  res.status(201).json({ success: true, message: 'Course created', data: { course } });
}

export async function getCourse(req, res) {
  sendList(res, { course: await service.getCourse(parseId(req.params.id), req.user) });
}

export async function updateCourse(req, res) {
  const course = await service.updateCourse(
    parseId(req.params.id),
    parse(updateCourseSchema, req.body),
    req.user,
  );
  sendList(res, { course });
}

export async function listClasses(req, res) {
  sendList(res, await service.listClasses(req.user, parse(listQuerySchema, req.query)));
}

export async function createClass(req, res) {
  const classSection = await service.createClass(parse(createClassSchema, req.body), req.user);
  res.status(201).json({ success: true, message: 'Class section created', data: { classSection } });
}

export async function getClass(req, res) {
  sendList(res, { classSection: await service.getClass(parseId(req.params.id), req.user) });
}

export async function updateClass(req, res) {
  const classSection = await service.updateClass(
    parseId(req.params.id),
    parse(updateClassSchema, req.body),
    req.user,
  );
  sendList(res, { classSection });
}

export async function listEnrollments(req, res) {
  sendList(res, await service.listEnrollments(req.user, parse(listQuerySchema, req.query)));
}

export async function createEnrollment(req, res) {
  const enrollment = await service.createEnrollment(parse(createEnrollmentSchema, req.body));
  res.status(201).json({ success: true, message: 'Student enrolled', data: { enrollment } });
}

export async function updateEnrollment(req, res) {
  const enrollment = await service.updateEnrollment(
    parseId(req.params.id),
    parse(updateEnrollmentSchema, req.body),
  );
  sendList(res, { enrollment });
}

export async function listTeachingAssignments(req, res) {
  sendList(res, await service.listTeachingAssignments(req.user, parse(listQuerySchema, req.query)));
}

export async function createTeachingAssignment(req, res) {
  const assignment = await service.createTeachingAssignment(
    parse(createTeachingAssignmentSchema, req.body),
    req.user,
  );
  res.status(201).json({ success: true, message: 'Teacher assigned', data: { assignment } });
}

export async function deleteTeachingAssignment(req, res) {
  await service.deleteTeachingAssignment(parseId(req.params.id), req.user);
  res.json({ success: true, message: 'Teaching assignment removed', data: {} });
}
