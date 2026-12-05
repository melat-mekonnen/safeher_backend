import { Router } from 'express';
import { z } from 'zod';
import { challengeController } from './challenge.controller.js';
import { authenticate } from '../../middlewares/authenticate.middleware.js';
import { optionalAuthenticate } from '../../middlewares/optional-authenticate.middleware.js';
import { authorize } from '../../middlewares/authorize.middleware.js';
import { validateRequest } from '../../middlewares/validate-request.middleware.js';
import { PERMISSIONS, LANGUAGES } from '../../shared/constants/permissions.js';
import { asyncHandler } from '../../shared/utils/http-response.js';

const router = Router();
const empty = z.object({}).passthrough();
const validate = (body = empty, params = empty, query = empty) => validateRequest(z.object({ body, params, query }));
const idParams = z.object({ id: z.coerce.number().int().positive() });
const manage = authorize(PERMISSIONS.CHALLENGES_MANAGE);
const langQuery = z.object({ lang: z.enum(LANGUAGES).optional() }).passthrough();
const paginationQuery = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  lang: z.enum(LANGUAGES).optional(),
}).passthrough();

const templateTranslation = z.object({
  languageCode: z.enum(LANGUAGES),
  title: z.string().trim().min(1).optional(),
  summary: z.string().optional(),
  instructions: z.string().optional(),
});
const categoryTranslation = z.object({
  languageCode: z.enum(LANGUAGES),
  name: z.string().trim().min(1),
  description: z.string().optional(),
});
const criterionSchema = z.object({
  code: z.string().trim().min(1).max(100),
  description: z.string().optional(),
  maxScore: z.number().positive(),
  sequenceNo: z.number().int().nonnegative().optional(),
});
const taskTranslation = z.object({
  languageCode: z.enum(LANGUAGES),
  prompt: z.string().trim().min(1),
  guidance: z.string().optional(),
});

// Categories
router.get('/challenge-categories', optionalAuthenticate, validate(empty, empty, langQuery), asyncHandler(challengeController.listCategories));
router.post('/challenge-categories', authenticate, manage, validate(z.object({
  code: z.string().trim().min(1).max(100),
  translations: z.array(categoryTranslation).min(1),
}).strict()), asyncHandler(challengeController.createCategory));
router.patch('/challenge-categories/:id', authenticate, manage, validate(z.object({
  code: z.string().trim().min(1).max(100).optional(),
  translations: z.array(categoryTranslation).optional(),
}).strict(), idParams), asyncHandler(challengeController.updateCategory));

// Templates (challenges)
router.get('/challenges', optionalAuthenticate, validate(empty, empty, paginationQuery.extend({
  categoryId: z.coerce.number().int().positive().optional(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  search: z.string().trim().max(200).optional(),
  includeDrafts: z.enum(['true', 'false']).optional(),
})), asyncHandler(challengeController.listTemplates));
router.post('/challenges', authenticate, manage, validate(z.object({
  categoryId: z.coerce.number().int().positive(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  minTeamSize: z.number().int().min(1).max(50).optional(),
  maxTeamSize: z.number().int().min(1).max(50).optional(),
  estimatedMinutes: z.number().int().positive().optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  translations: z.array(templateTranslation).min(1),
  criteria: z.array(criterionSchema).optional(),
}).strict()), asyncHandler(challengeController.createTemplate));
router.get('/challenges/:id', optionalAuthenticate, validate(empty, idParams, langQuery), asyncHandler(challengeController.getTemplate));
router.patch('/challenges/:id', authenticate, manage, validate(z.object({
  categoryId: z.coerce.number().int().positive().optional(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  minTeamSize: z.number().int().min(1).max(50).optional(),
  maxTeamSize: z.number().int().min(1).max(50).optional(),
  estimatedMinutes: z.number().int().positive().nullable().optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  translations: z.array(templateTranslation).optional(),
  criteria: z.array(criterionSchema).optional(),
}).strict(), idParams), asyncHandler(challengeController.updateTemplate));
router.delete('/challenges/:id', authenticate, manage, validate(empty, idParams), asyncHandler(challengeController.deleteTemplate));

// Tasks
router.get('/challenges/:id/tasks', optionalAuthenticate, validate(empty, idParams, langQuery), asyncHandler(challengeController.listTasks));
router.post('/challenges/:id/tasks', authenticate, manage, validate(z.object({
  sequenceNo: z.number().int().nonnegative(),
  taskType: z.enum(['discuss', 'choose_answer', 'write_message', 'solve_puzzle', 'plan_action']),
  responseType: z.enum(['text', 'option', 'file', 'mixed']),
  maxPoints: z.number().min(0).optional(),
  translations: z.array(taskTranslation).min(1),
}).strict(), idParams), asyncHandler(challengeController.createTask));
router.patch('/challenge-tasks/:id', authenticate, manage, validate(z.object({
  sequenceNo: z.number().int().nonnegative().optional(),
  taskType: z.enum(['discuss', 'choose_answer', 'write_message', 'solve_puzzle', 'plan_action']).optional(),
  responseType: z.enum(['text', 'option', 'file', 'mixed']).optional(),
  maxPoints: z.number().min(0).optional(),
  translations: z.array(taskTranslation).optional(),
}).strict(), idParams), asyncHandler(challengeController.updateTask));
router.delete('/challenge-tasks/:id', authenticate, manage, validate(empty, idParams), asyncHandler(challengeController.deleteTask));

// Scoring criteria
router.get('/challenges/:id/criteria', optionalAuthenticate, validate(empty, idParams), asyncHandler(challengeController.listCriteria));
router.post('/challenges/:id/criteria', authenticate, manage, validate(criterionSchema.strict(), idParams), asyncHandler(challengeController.createCriterion));

// Leaderboards
router.get('/challenges/:id/leaderboard', optionalAuthenticate, validate(empty, idParams), asyncHandler(challengeController.templateLeaderboard));
router.get('/challenges/:id/leaderboard/users', optionalAuthenticate, validate(empty, idParams), asyncHandler(challengeController.userLeaderboard));

// Rooms / teams
router.get('/challenge-rooms', authenticate, validate(empty, empty, paginationQuery.extend({
  status: z.enum(['waiting', 'active', 'submitted', 'completed', 'cancelled', 'expired']).optional(),
})), asyncHandler(challengeController.listMyRooms));
router.post('/challenge-rooms', authenticate, validate(z.object({
  templateId: z.coerce.number().int().positive(),
  matchingMode: z.enum(['open', 'random', 'invite']).optional(),
  languageCode: z.enum(LANGUAGES).optional(),
}).strict()), asyncHandler(challengeController.joinRoom));
router.post('/challenge-rooms/join', authenticate, validate(z.object({
  roomCode: z.string().trim().min(1).max(50),
}).strict()), asyncHandler(challengeController.joinByCode));
router.get('/challenge-rooms/:id', authenticate, validate(empty, idParams, langQuery), asyncHandler(challengeController.getRoom));
router.post('/challenge-rooms/:id/leave', authenticate, validate(empty, idParams), asyncHandler(challengeController.leaveRoom));
router.post('/challenge-rooms/:id/start', authenticate, validate(empty, idParams), asyncHandler(challengeController.startRoom));
router.post('/challenge-rooms/:id/complete', authenticate, validate(empty, idParams), asyncHandler(challengeController.completeRoom));

// Room collaboration
router.get('/challenge-rooms/:id/messages', authenticate, validate(empty, idParams), asyncHandler(challengeController.listMessages));
router.post('/challenge-rooms/:id/messages', authenticate, validate(z.object({
  content: z.string().trim().min(1).max(5000),
}).strict(), idParams), asyncHandler(challengeController.postMessage));
router.get('/challenge-rooms/:id/contributions', authenticate, validate(empty, idParams), asyncHandler(challengeController.listContributions));
router.post('/challenge-rooms/:id/contributions', authenticate, validate(z.object({
  taskId: z.coerce.number().int().positive(),
  contributionText: z.string().max(10000).optional(),
  fileId: z.coerce.number().int().positive().optional(),
}).strict(), idParams), asyncHandler(challengeController.addContribution));
router.get('/challenge-rooms/:id/submissions', authenticate, validate(empty, idParams), asyncHandler(challengeController.listSubmissions));
router.post('/challenge-rooms/:id/submissions', authenticate, validate(z.object({
  taskId: z.coerce.number().int().positive(),
  responseText: z.string().max(20000).optional(),
  fileId: z.coerce.number().int().positive().optional(),
  contributorIds: z.array(z.coerce.number().int().positive()).optional(),
}).strict(), idParams), asyncHandler(challengeController.submitTask));
router.post('/challenge-submissions/:id/scores', authenticate, validate(z.object({
  scores: z.array(z.object({
    criterionId: z.coerce.number().int().positive(),
    score: z.number().min(0),
  })).min(1),
}).strict(), idParams), asyncHandler(challengeController.scoreSubmission));

// Matching queue
router.get('/challenge-match/status', authenticate, validate(empty, empty, empty), asyncHandler(challengeController.matchStatus));
router.delete('/challenge-match', authenticate, validate(empty, empty, empty), asyncHandler(challengeController.cancelMatch));

// Achievements
router.get('/achievements', optionalAuthenticate, validate(empty, empty, langQuery), asyncHandler(challengeController.listAchievements));
router.get('/me/achievements', authenticate, validate(empty, empty, langQuery), asyncHandler(challengeController.myAchievements));

export default router;
