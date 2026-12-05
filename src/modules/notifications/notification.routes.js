import { Router } from 'express';
import { z } from 'zod';
import { notificationService } from './notification.service.js';
import { authenticate } from '../../middlewares/authenticate.middleware.js';
import { validateRequest } from '../../middlewares/validate-request.middleware.js';
import { asyncHandler } from '../../shared/utils/http-response.js';
import { sendSuccess } from '../../shared/utils/http-response.js';

const router = Router();
const empty = z.object({}).passthrough();
const validate = (body = empty, params = empty, query = empty) => validateRequest(z.object({ body, params, query }));
const idParams = z.object({ id: z.coerce.number().int().positive() });

const controller = {
  list: (request, response) => notificationService.list(request.user.id, request.query).then((result) => sendSuccess(response, result.data, result.meta)),
  unreadCount: (request, response) => notificationService.unreadCount(request.user.id).then((data) => sendSuccess(response, { unreadCount: data })),
  get: (request, response) => notificationService.get(request.user.id, request.validated.params.id).then((data) => sendSuccess(response, data)),
  markRead: (request, response) => notificationService.markRead(request.user.id, request.validated.params.id).then((data) => sendSuccess(response, data)),
  markAllRead: (request, response) => notificationService.markAllRead(request.user.id).then((data) => sendSuccess(response, data)),
  remove: (request, response) => notificationService.remove(request.user.id, request.validated.params.id).then((data) => sendSuccess(response, data)),
};

router.get('/notifications', authenticate, validate(empty, empty, z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  unread: z.enum(['true', 'false']).optional(),
  type: z.string().trim().max(100).optional(),
}).passthrough()), asyncHandler(controller.list));
router.get('/notifications/unread-count', authenticate, validate(empty, empty, empty), asyncHandler(controller.unreadCount));
router.get('/notifications/:id', authenticate, validate(empty, idParams), asyncHandler(controller.get));
router.patch('/notifications/:id/read', authenticate, validate(empty, idParams), asyncHandler(controller.markRead));
router.patch('/notifications/read-all', authenticate, validate(empty, empty, empty), asyncHandler(controller.markAllRead));
router.delete('/notifications/:id', authenticate, validate(empty, idParams), asyncHandler(controller.remove));

export default router;
