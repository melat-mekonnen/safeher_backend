import { Router } from 'express';
import { z } from 'zod';
import { usersController } from './users.controller.js';
import { authenticate } from '../../middlewares/authenticate.middleware.js';
import { authorize } from '../../middlewares/authorize.middleware.js';
import { validateRequest } from '../../middlewares/validate-request.middleware.js';
import { PERMISSIONS } from '../../shared/constants/permissions.js';
import { asyncHandler } from '../../shared/utils/http-response.js';

const router = Router();
const empty = z.object({}).passthrough();
const validation = (body = empty, params = empty, query = empty) => validateRequest(z.object({ body, params, query }));
const profileSchema = z.object({
  displayName: z.string().trim().min(1).max(200).optional(),
  email: z.union([z.string().email(), z.literal('')]).optional(),
  phone: z.union([z.string().trim().min(5).max(40), z.literal('')]).optional(),
  avatarFileId: z.number().int().positive().nullable().optional(),
}).strict();

router.use(authenticate);
router.get('/me', asyncHandler(usersController.getMe));
router.patch('/me', validation(profileSchema), asyncHandler(usersController.updateMe));
router.patch('/me/preferences', validation(z.object({
  languageCode: z.enum(['en', 'am', 'om']).optional(),
  fontScale: z.enum(['small', 'normal', 'large', 'extra_large']).optional(),
  highContrast: z.boolean().optional(),
  captionsEnabled: z.boolean().optional(),
  audioEnabled: z.boolean().optional(),
  reducedMotion: z.boolean().optional(),
  notificationsEnabled: z.boolean().optional(),
}).strict()), asyncHandler(usersController.updatePreferences));

router.get('/', authorize(PERMISSIONS.USERS_READ, PERMISSIONS.USERS_MANAGE), asyncHandler(usersController.list));
router.get('/roles', authorize(PERMISSIONS.USERS_READ, PERMISSIONS.ROLES_MANAGE), asyncHandler(usersController.roles));
router.get('/permissions', authorize(PERMISSIONS.ROLES_MANAGE), asyncHandler(usersController.permissions));
router.get('/:id', authorize(PERMISSIONS.USERS_READ, PERMISSIONS.USERS_MANAGE), validation(empty, z.object({ id: z.coerce.number().int().positive() })), asyncHandler(usersController.getById));
router.post('/', authorize(PERMISSIONS.USERS_MANAGE), validation(z.object({
  displayName: z.string().trim().min(1).max(200),
  email: z.string().email().optional(),
  phone: z.string().trim().min(5).max(40).optional(),
  password: z.string().min(12).max(128),
  languageCode: z.enum(['en', 'am', 'om']).optional(),
  roleId: z.number().int().positive().optional(),
}).refine((value) => value.email || value.phone)), asyncHandler(usersController.create));
router.patch('/:id', authorize(PERMISSIONS.USERS_MANAGE), validation(profileSchema, z.object({ id: z.coerce.number().int().positive() })), asyncHandler(usersController.update));
router.patch('/:id/status', authorize(PERMISSIONS.USERS_MANAGE), validation(z.object({
  status: z.enum(['active', 'suspended', 'deactivated']),
}), z.object({ id: z.coerce.number().int().positive() })), asyncHandler(usersController.setStatus));
router.post('/:id/roles', authorize(PERMISSIONS.ROLES_MANAGE), validation(z.object({
  roleId: z.number().int().positive(),
}), z.object({ id: z.coerce.number().int().positive() })), asyncHandler(usersController.assignRole));
router.delete('/:id/roles/:roleId', authorize(PERMISSIONS.ROLES_MANAGE), validation(empty, z.object({
  id: z.coerce.number().int().positive(),
  roleId: z.coerce.number().int().positive(),
})), asyncHandler(usersController.removeRole));
router.put('/roles/:id/permissions', authorize(PERMISSIONS.ROLES_MANAGE), validation(z.object({
  permissionIds: z.array(z.number().int().positive()),
}), z.object({ id: z.coerce.number().int().positive() })), asyncHandler(usersController.setRolePermissions));

export default router;
