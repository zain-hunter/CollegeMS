import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    errors: [],
  });
}

export function errorHandler(error, req, res, next) {
  let statusCode = error instanceof AppError ? error.statusCode : 500;
  let message = error instanceof AppError ? error.message : 'Request failed';
  let errors = error instanceof AppError ? error.errors : [];

  if (error instanceof mongoose.Error.ValidationError) {
    statusCode = 422;
    message = 'Validation failed';
    errors = Object.values(error.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
  }

  if (error?.code === 11000) {
    statusCode = 409;
    message = 'A record with unique fields already exists';
  }

  logger.error(
    {
      err: error,
      correlationId: req.correlationId,
      method: req.method,
      path: req.originalUrl,
    },
    'Request failed',
  );

  res.status(statusCode).json({
    success: false,
    message: env.isProduction && statusCode === 500 ? 'Request failed' : message,
    errors: env.isProduction && statusCode === 500 ? [] : errors,
  });
}
