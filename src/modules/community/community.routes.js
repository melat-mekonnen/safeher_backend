import { Router } from 'express';
import { z } from 'zod';
import { communityController } from './community.controller.js';
import { authenticate } from '../../middlewares/authenticate.middleware.js';
import { optionalAuthenticate } from '../../middlewares/optional-authenticate.middleware.js';
import { authorize } from '../../middlewares/authorize.middleware.js';
import { validateRequest } from '../../middlewares/validate-request.middleware.js';
import { PERMISSIONS } from '../../shared/constants/permissions.js';
import { asyncHandler } from '../../shared/utils/http-response.js';
import { LANGUAGES } from '../../shared/constants/permissions.js';

const router = Router();
const empty = z.object({}).passthrough();
const validate = (body = empty, params = empty, query = empty) => validateRequest(z.object({ body, params, query }));
const idParams = z.object({ id: z.coerce.number().int().positive() });
const langQuery = z.object({ lang: z.enum(LANGUAGES).optional() }).passthrough();
const translationSchema = z.object({
  languageCode: z.enum(LANGUAGES),
  name: z.string().trim().min(1).optional(),
  description: z.string().optional(),
  title: z.string().trim().min(1).optional(),
  context_text: z.string().optional(),
  discussion_question: z.string().optional(),
  label: z.string().trim().min(1).optional(),
  explanation: z.string().optional(),
});
const paginationQuery = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  lang: z.enum(LANGUAGES).optional(),
}).passthrough();

// Anonymous identity
router.get('/community/me/alias', authenticate, asyncHandler(communityController.getAlias));
router.put('/community/me/alias', authenticate, validate(z.object({
  alias: z.string().trim().min(2).max(60).optional(),
  avatarKey: z.string().trim().max(255).optional(),
}).strict()), asyncHandler(communityController.updateAlias));

// Categories and topics
router.get('/community/categories', optionalAuthenticate, validate(empty, empty, langQuery), asyncHandler(communityController.listCategories));
router.post('/community/categories', authenticate, authorize(PERMISSIONS.COMMUNITY_MANAGE, PERMISSIONS.CONTENT_MANAGE), validate(z.object({
  code: z.string().trim().min(1).max(100),
  isActive: z.boolean().optional(),
  translations: z.array(translationSchema).min(1),
}).strict()), asyncHandler(communityController.createCategory));
router.patch('/community/categories/:id', authenticate, authorize(PERMISSIONS.COMMUNITY_MANAGE, PERMISSIONS.CONTENT_MANAGE), validate(z.object({
  code: z.string().trim().min(1).max(100).optional(),
  isActive: z.boolean().optional(),
  translations: z.array(translationSchema).optional(),
}).strict(), idParams), asyncHandler(communityController.updateCategory));
router.delete('/community/categories/:id', authenticate, authorize(PERMISSIONS.COMMUNITY_MANAGE, PERMISSIONS.CONTENT_MANAGE), validate(empty, idParams), asyncHandler(communityController.deleteCategory));

router.get('/community/topics', optionalAuthenticate, validate(empty, empty, paginationQuery), asyncHandler(communityController.listTopics));
router.post('/community/topics', authenticate, authorize(PERMISSIONS.COMMUNITY_MANAGE, PERMISSIONS.CONTENT_MANAGE), validate(z.object({
  categoryId: z.coerce.number().int().positive(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  translations: z.array(z.object({
    languageCode: z.enum(LANGUAGES),
    title: z.string().trim().min(1),
    context_text: z.string().min(1),
    discussion_question: z.string().optional(),
  })).min(1),
}).strict()), asyncHandler(communityController.createTopic));
router.get('/community/topics/:id', optionalAuthenticate, validate(empty, idParams, langQuery), asyncHandler(communityController.getTopic));
router.patch('/community/topics/:id', authenticate, authorize(PERMISSIONS.COMMUNITY_MANAGE, PERMISSIONS.CONTENT_MANAGE), validate(z.object({
  categoryId: z.coerce.number().int().positive().optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  translations: z.array(z.object({
    languageCode: z.enum(LANGUAGES),
    title: z.string().trim().min(1).optional(),
    context_text: z.string().optional(),
    discussion_question: z.string().optional(),
  })).optional(),
}).strict(), idParams), asyncHandler(communityController.updateTopic));
router.delete('/community/topics/:id', authenticate, authorize(PERMISSIONS.COMMUNITY_MANAGE, PERMISSIONS.CONTENT_MANAGE), validate(empty, idParams), asyncHandler(communityController.deleteTopic));

// Posts
router.get('/community/posts', optionalAuthenticate, validate(empty, empty, paginationQuery.extend({
  topicId: z.coerce.number().int().positive().optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  search: z.string().trim().max(200).optional(),
  status: z.enum(['pending', 'published', 'hidden', 'removed']).optional(),
  mine: z.enum(['true', 'false']).optional(),
  sort: z.enum(['newest', 'oldest']).optional(),
})), asyncHandler(communityController.listPosts));
router.post('/community/posts', authenticate, validate(z.object({
  topicId: z.coerce.number().int().positive(),
  content: z.string().trim().min(1).max(10000),
}).strict()), asyncHandler(communityController.createPost));
router.get('/community/posts/:id', optionalAuthenticate, validate(empty, idParams, langQuery), asyncHandler(communityController.getPost));
router.patch('/community/posts/:id', authenticate, validate(z.object({
  topicId: z.coerce.number().int().positive().optional(),
  content: z.string().trim().min(1).max(10000).optional(),
}).strict().refine((value) => value.topicId !== undefined || value.content !== undefined, { message: 'Nothing to update' }), idParams), asyncHandler(communityController.updatePost));
router.delete('/community/posts/:id', authenticate, validate(empty, idParams), asyncHandler(communityController.deletePost));

// Comments
router.get('/community/posts/:id/comments', optionalAuthenticate, validate(empty, idParams, paginationQuery.extend({
  mine: z.enum(['true', 'false']).optional(),
  status: z.enum(['pending', 'published', 'hidden', 'removed']).optional(),
})), asyncHandler(communityController.listComments));
router.post('/community/posts/:id/comments', authenticate, validate(z.object({
  content: z.string().trim().min(1).max(5000),
  parentCommentId: z.coerce.number().int().positive().optional(),
}).strict(), idParams), asyncHandler(communityController.createComment));
router.patch('/community/comments/:id', authenticate, validate(z.object({
  content: z.string().trim().min(1).max(5000),
}).strict(), idParams), asyncHandler(communityController.updateComment));
router.delete('/community/comments/:id', authenticate, validate(empty, idParams), asyncHandler(communityController.deleteComment));

// Reactions
const reactionBody = z.object({
  reactionType: z.enum(['support', 'helpful', 'agree']),
}).strict();
router.post('/community/posts/:id/reactions', authenticate, validate(reactionBody, idParams), asyncHandler(communityController.reactToPost));
router.delete('/community/posts/:id/reactions', authenticate, validate(empty, idParams), asyncHandler(communityController.removePostReaction));
router.post('/community/comments/:id/reactions', authenticate, validate(reactionBody, idParams), asyncHandler(communityController.reactToComment));
router.delete('/community/comments/:id/reactions', authenticate, validate(empty, idParams), asyncHandler(communityController.removeCommentReaction));

// Reporting
router.get('/community/report-reasons', optionalAuthenticate, validate(empty, empty, langQuery), asyncHandler(communityController.listReportReasons));
router.post('/community/reports', authenticate, validate(z.object({
  postId: z.coerce.number().int().positive().optional(),
  commentId: z.coerce.number().int().positive().optional(),
  reasonId: z.coerce.number().int().positive(),
  details: z.string().trim().max(2000).optional(),
}).strict().refine((value) => Boolean(value.postId) !== Boolean(value.commentId), { message: 'Provide exactly one of postId or commentId' })), asyncHandler(communityController.reportContent));
router.get('/community/reports/mine', authenticate, validate(empty, empty, paginationQuery), asyncHandler(communityController.myReports));

export default router;
