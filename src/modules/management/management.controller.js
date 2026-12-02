import { AppError } from '../../utils/errors.js';
import * as service from './management.service.js';
import {
  departmentPerformanceQuerySchema,
  overviewQuerySchema,
} from './management.validators.js';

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

export async function getOverview(req, res) {
  const overview = await service.getInstitutionOverview(parse(overviewQuerySchema, req.query));
  res.json({ success: true, message: 'Request successful', data: { overview } });
}

export async function getDepartmentPerformance(req, res) {
  const performance = await service.getDepartmentPerformance(
    req.user,
    parse(departmentPerformanceQuerySchema, req.query),
  );
  res.json({ success: true, message: 'Request successful', data: { performance } });
}
