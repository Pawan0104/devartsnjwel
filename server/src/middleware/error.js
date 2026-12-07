import mongoose from 'mongoose';
import { AppError } from '../utils/AppError.js';
import { fail } from '../utils/response.js';
import { env } from '../config/env.js';

export const notFoundHandler = (req, _res, next) => next(new AppError(404, 'NOT_FOUND', `Route ${req.method} ${req.path} not found`));

export function errorHandler(err, _req, res, _next) {
  let status = err.status || 500;
  let code = err.code || 'INTERNAL';
  let message = err.message || 'Something went wrong';
  let details;

  if (err instanceof mongoose.Error.ValidationError) {
    status = 400; code = 'VALIDATION_ERROR'; details = err.errors;
  } else if (err.code === 11000) {
    status = 409; code = 'CONFLICT'; message = 'A record with that unique value already exists';
    details = Object.keys(err.keyPattern || {});
  } else if (err.name === 'CastError') {
    status = 400; code = 'VALIDATION_ERROR'; message = 'Invalid identifier';
  } else if (err.name === 'MulterError') {
    status = 400; code = 'VALIDATION_ERROR'; message = err.message;
  }

  if (!env.isProd && status >= 500) console.error('[error]', err);
  return fail(res, status, code, message, details);
}
