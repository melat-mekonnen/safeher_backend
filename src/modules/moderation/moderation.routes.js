import { Router } from 'express';
import { z } from 'zod';
import { moderationController } from './moderation.controller.js';
import { authenticate } from '../../middlewares/authenticate.middleware.js';
import { authorize } from '../../middlewares/authorize.middleware.js';
import { validateRequest } from '../../middlewares/validate-request.middleware.js';
import { PERMISSIONS, LANGUAGES } from '../../shared/constants/permissions.js';
import { asyncHandler } from '../../shared/utils/http-response.js';

const router = Router();
const empty = z.object({}).passthrough();
const validate = (body = empty, params = empty, query = empty) => validateRequest(z.object({ body, params, query }));
const idParams = z.object({ id: z.coerce.number().int().positive() });
const moderate = [authenticate, authorize(PERMISSIONS.MODERATION_MANAGE)];
const paginationQuery = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  lang: z.enum(LANGUAGES).optional(),
}).passthrough();

router.get('/moderation/reports', ...moderate, validate(empty, empty, paginationQuery.extend({
  status: z.enum(['open', 'reviewing', 'resolved', 'dismissed']).optional(),
  type: z.enum(['post', 'comment']).optional(),
  postId: z.coerce.number().int().positive().optional(),
  commentId: z.coerce.number().int().positive().optional(),
})), asyncHandler(moderationController.listReports));
router.get('/moderation/reports/:id', ...moderate, validate(empty, idParams, z.object({ lang: z.enum(LANGUAGES).optional() })), asyncHandler(moderationController.getReport));
router.post('/moderation/reports/:id/review', ...moderate, validate(z.object({
  decision: z.enum(['uphold', 'dismiss', 'edit_required', 'escalate']),
  reviewNote: z.string().trim().max(2000).optional(),
}).strict(), idParams), asyncHandler(moderationController.reviewReport));

router.get('/moderation/pending', ...moderate, validate(empty, empty, paginationQuery), asyncHandler(moderationController.listPending));
router.post('/moderation/posts/:id/decision', ...moderate, validate(z.object({
  decision: z.enum(['approve', 'reject', 'hide', 'restore']),
  note: z.string().trim().max(2000).optional(),
}).strict(), idParams), asyncHandler(moderationController.decidePost));
router.post('/moderation/comments/:id/decision', ...moderate, validate(z.object({
  decision: z.enum(['approve', 'reject', 'hide', 'restore']),
  note: z.string().trim().max(2000).optional(),
}).strict(), idParams), asyncHandler(moderationController.decideComment));
router.get('/moderation/posts/:id/history', ...moderate, validate(empty, idParams), asyncHandler((request, response) => moderationController.contentHistory(request, response, 'post')));
router.get('/moderation/comments/:id/history', ...moderate, validate(empty, idParams), asyncHandler((request, response) => moderationController.contentHistory(request, response, 'comment')));

const ruleTranslation = z.object({
  languageCode: z.enum(LANGUAGES),
  label: z.string().trim().min(1),
  explanation: z.string().optional(),
  reviewer_guidance: z.string().optional(),
});
const ruleTerm = z.object({
  languageCode: z.enum(LANGUAGES),
  termPattern: z.string().trim().min(1).max(500),
  matchType: z.enum(['exact', 'phrase', 'pattern']).optional(),
  isActive: z.boolean().optional(),
});

router.get('/moderation/rules', ...moderate, validate(empty, empty, paginationQuery.extend({
  category: z.string().trim().max(100).optional(),
  enabled: z.enum(['true', 'false']).optional(),
})), asyncHandler(moderationController.listRules));
router.post('/moderation/rules', ...moderate, validate(z.object({
  ruleCode: z.string().trim().min(1).max(100),
  ruleCategory: z.enum(['harassment', 'threat', 'hate_speech', 'personal_data', 'sexual_harassment', 'victim_blame', 'other']),
  action: z.enum(['allow', 'flag_for_review', 'block']),
  severity: z.enum(['low', 'medium', 'high', 'critical']),
  isEnabled: z.boolean().optional(),
  translations: z.array(ruleTranslation).optional(),
  terms: z.array(ruleTerm).optional(),
}).strict()), asyncHandler(moderationController.createRule));
router.patch('/moderation/rules/:id', ...moderate, validate(z.object({
  ruleCategory: z.enum(['harassment', 'threat', 'hate_speech', 'personal_data', 'sexual_harassment', 'victim_blame', 'other']).optional(),
  action: z.enum(['allow', 'flag_for_review', 'block']).optional(),
  severity: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  isEnabled: z.boolean().optional(),
  translations: z.array(ruleTranslation).optional(),
  terms: z.array(ruleTerm).optional(),
}).strict(), idParams), asyncHandler(moderationController.updateRule));

router.get('/moderation/stats', ...moderate, validate(empty, empty, empty), asyncHandler(moderationController.stats));

export default router;
