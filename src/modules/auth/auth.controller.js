import { authService, unavailableTokenStorage } from './auth.service.js';
import { sendSuccess } from '../../shared/utils/http-response.js';

export const authController = {
  register: async (request, response) => sendSuccess(response, await authService.register(request.body), {}, 201),
  login: async (request, response) => sendSuccess(response, await authService.login(request.body.identifier, request.body.password)),
  me: async (request, response) => sendSuccess(response, await authService.currentUser(request.user.id)),
  changePassword: async (request, response) => sendSuccess(response, await authService.changePassword(
    request.user.id,
    request.body.currentPassword,
    request.body.newPassword,
  )),
  refresh: async () => unavailableTokenStorage('Refresh-token rotation'),
  logout: async () => unavailableTokenStorage('Refresh-token revocation'),
  forgotPassword: async () => unavailableTokenStorage('Password reset'),
  resetPassword: async () => unavailableTokenStorage('Password reset'),
};
