import { ValidationError } from '../shared/errors/app-errors.js';

export function validateRequest(schema) {
  return (request, _response, next) => {
    const parsed = schema.safeParse({
      body: request.body ?? {},
      params: request.params,
      query: request.query,
    });
    if (!parsed.success) {
      return next(new ValidationError(parsed.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }))));
    }
    request.validated = parsed.data;
    return next();
  };
}
