import { AuthorizationError } from '../shared/errors/app-errors.js';

export function authorize(...requiredPermissions) {
  return (request, _response, next) => {
    const permissions = request.user?.permissions || [];
    if (requiredPermissions.length && !requiredPermissions.some((permission) => permissions.includes(permission))) {
      return next(new AuthorizationError());
    }
    return next();
  };
}
