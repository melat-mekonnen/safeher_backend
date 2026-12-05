import { Router } from 'express';
import { z } from 'zod';
import { offlineController } from './offline.controller.js';
import { authenticate } from '../../middlewares/authenticate.middleware.js';
import { optionalAuthenticate } from '../../middlewares/optional-authenticate.middleware.js';
import { authorize } from '../../middlewares/authorize.middleware.js';
import { validateRequest } from '../../middlewares/validate-request.middleware.js';
import { PERMISSIONS } from '../../shared/constants/permissions.js';
import { LANGUAGES } from '../../shared/constants/permissions.js';
import { asyncHandler } from '../../shared/utils/http-response.js';

const router = Router();
const empty = z.object({}).passthrough();
const validate = (body = empty, params = empty, query = empty) => validateRequest(z.object({ body, params, query }));
const idParams = z.object({ id: z.coerce.number().int().positive() });
const offlineManage = authorize(PERMISSIONS.OFFLINE_MANAGE, PERMISSIONS.LEARNING_MANAGE, PERMISSIONS.CONTENT_MANAGE);
const paginationQuery = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
}).passthrough();
const packQuery = paginationQuery.extend({
  status: z.enum(['draft', 'published', 'archived']).optional(),
  q: z.string().trim().max(100).optional(),
});
const translationSchema = z.object({
  languageCode: z.enum(LANGUAGES),
  title: z.string().trim().max(300).optional(),
  description: z.string().optional(),
});

router.get('/offline-packs', optionalAuthenticate, validate(empty, empty, packQuery), asyncHandler(offlineController.listPacks));
router.get('/offline-packs/:id', optionalAuthenticate, validate(empty, idParams), asyncHandler(offlineController.getPack));

router.post('/offline-packs', authenticate, offlineManage, validate(z.object({
  code: z.string().trim().min(1).max(100),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  translations: z.array(translationSchema).optional(),
  lessonIds: z.array(z.coerce.number().int().positive()).max(500).optional(),
}).strict()), asyncHandler(offlineController.createPack));
router.patch('/offline-packs/:id', authenticate, offlineManage, validate(z.object({
  code: z.string().trim().min(1).max(100).optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
}).strict(), idParams), asyncHandler(offlineController.updatePack));
router.put('/offline-packs/:id/translations', authenticate, offlineManage, validate(translationSchema, idParams), asyncHandler(offlineController.upsertTranslation));
router.put('/offline-packs/:id/lessons', authenticate, offlineManage, validate(z.object({
  lessonIds: z.array(z.coerce.number().int().positive()).max(500),
}).strict(), idParams), asyncHandler(offlineController.setLessons));

router.post('/offline-packs/:id/download', authenticate, validate(empty, idParams), asyncHandler(offlineController.download));
router.get('/offline/downloads', authenticate, validate(empty, empty, empty), asyncHandler(offlineController.listDownloads));
router.post('/offline/downloads/:id/sync', authenticate, validate(z.object({
  direction: z.enum(['upload', 'download', 'both']).optional(),
  status: z.string().trim().max(50).optional(),
  records: z.array(z.record(z.unknown())).max(1000).optional(),
  recordsUploaded: z.coerce.number().int().nonnegative().optional(),
  errorSummary: z.string().max(2000).optional(),
}).strict(), idParams), asyncHandler(offlineController.sync));

router.get('/offline/sync-logs', authenticate, offlineManage, validate(empty, empty, paginationQuery.extend({
  downloadId: z.coerce.number().int().positive().optional(),
  syncStatus: z.string().trim().max(50).optional(),
})), asyncHandler(offlineController.listSyncLogs));

export default router;
