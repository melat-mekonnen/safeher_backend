import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AuthenticationError } from '../shared/errors/app-errors.js';
import { authRepository } from '../modules/auth/auth.repository.js';

export async function authenticate(request, _response, next) {
  const authorization = request.headers.authorization;
  if (!authorization?.startsWith('Bearer ')) return next(new AuthenticationError());
  let claims;
  try {
    claims = jwt.verify(authorization.slice(7), env.JWT_SECRET);
  } catch {
    return next(new AuthenticationError('Invalid or expired token'));
  }
  if (claims.type !== 'access' || !claims.sub) return next(new AuthenticationError('Invalid access token'));
  try {
    const user = await authRepository.findUserById(claims.sub);
    if (!user || user.account_status !== 'active') return next(new AuthenticationError('Account is unavailable'));
    const access = await authRepository.permissionsForUser(user.id);
    request.user = {
      id: user.id,
      displayName: user.display_name,
      roles: access.roles,
      permissions: access.permissions,
    };
    return next();
  } catch (error) {
    return next(error);
  }
}
