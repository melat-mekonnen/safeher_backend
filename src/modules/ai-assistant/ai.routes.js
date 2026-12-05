import { Router } from 'express';
import { z } from 'zod';
import { aiController } from './ai.controller.js';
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
const knowledgeManage = authorize(PERMISSIONS.KNOWLEDGE_MANAGE, PERMISSIONS.CONTENT_MANAGE);
const paginationQuery = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
}).passthrough();

router.post('/ai/chat', optionalAuthenticate, validate(z.object({
  message: z.string().trim().min(1).max(4000),
  conversationId: z.coerce.number().int().positive().optional(),
  guestSessionId: z.string().trim().min(8).max(100).optional(),
  languageCode: z.enum(LANGUAGES).optional(),
}).strict()), asyncHandler(aiController.chat));

router.get('/ai/conversations', authenticate, validate(empty, empty, paginationQuery), asyncHandler(aiController.listConversations));
router.get('/ai/conversations/:id', authenticate, validate(empty, idParams), asyncHandler(aiController.getConversation));
router.delete('/ai/conversations/:id', authenticate, validate(empty, idParams), asyncHandler(aiController.deleteConversation));

router.get('/knowledge-sources', authenticate, validate(empty, empty, paginationQuery.extend({
  verificationStatus: z.enum(['pending', 'approved', 'rejected']).optional(),
  sourceType: z.string().trim().max(50).optional(),
  languageCode: z.enum(LANGUAGES).optional(),
  q: z.string().trim().max(200).optional(),
})), asyncHandler(aiController.listKnowledgeSources));
router.get('/knowledge-sources/:id', authenticate, validate(empty, idParams), asyncHandler(aiController.getKnowledgeSource));
router.post('/knowledge-sources', authenticate, knowledgeManage, validate(z.object({
  title: z.string().trim().min(1).max(300),
  languageCode: z.enum(LANGUAGES).optional(),
  sourceType: z.string().trim().max(50).optional(),
  sourceUrl: z.string().trim().url().max(2000).optional(),
  fileId: z.coerce.number().int().positive().optional(),
  verificationStatus: z.enum(['pending', 'approved', 'rejected']).optional(),
  chunks: z.array(z.string().trim().min(1)).max(200).optional(),
}).strict()), asyncHandler(aiController.createKnowledgeSource));
router.patch('/knowledge-sources/:id', authenticate, knowledgeManage, validate(z.object({
  title: z.string().trim().min(1).max(300).optional(),
  languageCode: z.enum(LANGUAGES).optional(),
  sourceType: z.string().trim().max(50).optional(),
  sourceUrl: z.string().trim().url().max(2000).optional(),
  fileId: z.coerce.number().int().positive().optional(),
  verificationStatus: z.enum(['pending', 'approved', 'rejected']).optional(),
}).strict(), idParams), asyncHandler(aiController.updateKnowledgeSource));
router.post('/knowledge-sources/:id/chunks', authenticate, knowledgeManage, validate(z.object({
  chunkText: z.string().trim().min(1).max(20000).optional(),
  text: z.string().trim().min(1).max(20000).optional(),
}).strict().refine((value) => value.chunkText || value.text, { message: 'chunkText is required' }), idParams), asyncHandler(aiController.addChunk));
router.get('/knowledge-sources/:id/chunks', authenticate, validate(empty, idParams), asyncHandler(aiController.listChunks));

export default router;
