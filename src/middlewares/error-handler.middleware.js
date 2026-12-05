import { logger } from '../config/logger.js';
import { AppError } from '../shared/errors/app-errors.js';

export function errorHandler(error, _request, response, _next) {
  const knownError = error instanceof AppError;
  const statusCode = knownError ? error.statusCode : 500;
  const code = knownError ? error.code : 'INTERNAL_ERROR';
  if (statusCode >= 500) logger.error({ err: error }, 'Unhandled request error');
  return response.status(statusCode).json({
    success: false,
    data: null,
    error: {
      code,
      message: knownError ? error.message : 'An unexpected error occurred',
      ...(error.details ? { details: error.details } : {}),
    },
  });
}
