import { authenticate } from './authenticate.middleware.js';

export function optionalAuthenticate(request, response, next) {
  if (!request.headers.authorization) return next();
  return authenticate(request, response, next);
}
