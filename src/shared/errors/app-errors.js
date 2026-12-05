export class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', details) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}
export class ValidationError extends AppError {
  constructor(details) { super('Validation failed', 400, 'VALIDATION_ERROR', details); }
}
export class AuthenticationError extends AppError {
  constructor(message = 'Authentication required') { super(message, 401, 'AUTHENTICATION_ERROR'); }
}
export class AuthorizationError extends AppError {
  constructor(message = 'Insufficient permissions') { super(message, 403, 'AUTHORIZATION_ERROR'); }
}
export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') { super(message, 404, 'NOT_FOUND'); }
}
export class ConflictError extends AppError {
  constructor(message = 'Resource conflict') { super(message, 409, 'CONFLICT'); }
}
export class DatabaseError extends AppError {
  constructor(message = 'Database operation failed') { super(message, 503, 'DATABASE_ERROR'); }
}
export class NotImplementedError extends AppError {
  constructor(message) { super(message, 501, 'FEATURE_NOT_CONFIGURED'); }
}
