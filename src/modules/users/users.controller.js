import { usersService } from './users.service.js';
import { sendSuccess } from '../../shared/utils/http-response.js';

export const usersController = {
  getMe: async (request, response) => sendSuccess(response, await usersService.getProfile(request.user.id)),
  updateMe: async (request, response) => sendSuccess(response, await usersService.updateProfile(request.user.id, request.body)),
  updatePreferences: async (request, response) => sendSuccess(response, await usersService.updatePreferences(request.user.id, request.body)),
  list: async (request, response) => {
    const result = await usersService.list(request.query);
    return sendSuccess(response, result.users, result.meta);
  },
  getById: async (request, response) => sendSuccess(response, await usersService.getById(request.params.id)),
  create: async (request, response) => sendSuccess(response, await usersService.create(request.body, request.user.id), {}, 201),
  update: async (request, response) => sendSuccess(response, await usersService.updateById(request.params.id, request.body)),
  setStatus: async (request, response) => sendSuccess(response, await usersService.setStatus(request.params.id, request.body.status)),
  roles: async (_request, response) => sendSuccess(response, await usersService.getRoles()),
  permissions: async (_request, response) => sendSuccess(response, await usersService.getPermissions()),
  assignRole: async (request, response) => sendSuccess(response, await usersService.assignRole(
    request.params.id,
    request.body.roleId,
    request.user.id,
  ), {}, 201),
  removeRole: async (request, response) => sendSuccess(response, await usersService.removeRole(request.params.id, request.params.roleId)),
  setRolePermissions: async (request, response) => sendSuccess(response, await usersService.setRolePermissions(
    request.params.id,
    request.body.permissionIds,
  )),
};
