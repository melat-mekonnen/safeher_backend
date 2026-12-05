import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AuthenticationError } from '../shared/errors/app-errors.js';

export function authenticate(request, _response, next) {
  const authorization = request.headers.authorization;
  if (!authorization?.startsWith('Bearer ')) return next(new AuthenticationError());
  try {
    request.user = jwt.verify(authorization.slice(7), env.JWT_SECRET);
    return next();
  } catch {
    return next(new AuthenticationError('Invalid or expired token'));
  }
}
