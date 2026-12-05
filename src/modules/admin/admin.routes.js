import { Router } from 'express';
import { z } from 'zod';
import { adminService } from './admin.service.js';
import { authenticate } from '../../middlewares/authenticate.middleware.js';
import { authorize } from '../../middlewares/authorize.middleware.js';
import { validateRequest } from '../../middlewares/validate-request.middleware.js';
import { PERMISSIONS } from '../../shared/constants/permissions.js';
import { asyncHandler, sendSuccess } from '../../shared/utils/http-response.js';

const router = Router();
const empty = z.object({}).passthrough();
const validate = (body = empty, params = empty, query = empty) => validateRequest(z.object({ body, params, query }));
const idParams = z.object({ id: z.coerce.number().int().positive() });
const auditRead = authorize(PERMISSIONS.AUDIT_READ, PERMISSIONS.USERS_MANAGE, PERMISSIONS.MODERATION_MANAGE);

router.get('/admin/audit-logs', authenticate, auditRead, validate(empty, empty, z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  actorId: z.coerce.number().int().positive().optional(),
  entityType: z.string().trim().max(100).optional(),
  action: z.string().trim().max(200).optional(),
  from: z.string().optional(),
  to: z.string().optional(),
}).passthrough()), asyncHandler((request, response) => adminService.listAuditLogs(request.query).then((result) => sendSuccess(response, result.data, result.meta))));
router.get('/admin/audit-logs/:id', authenticate, auditRead, validate(empty, idParams), asyncHandler((request, response) => adminService.auditLog(request.validated.params.id).then((data) => sendSuccess(response, data))));
router.get('/admin/platform-stats', authenticate, auditRead, validate(empty, empty, empty), asyncHandler((_request, response) => adminService.platformStats().then((data) => sendSuccess(response, data))));

export default router;
