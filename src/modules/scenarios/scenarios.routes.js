import { Router } from 'express';
import { z } from 'zod';
import { scenariosController } from './scenarios.controller.js';
import { authenticate } from '../../middlewares/authenticate.middleware.js';
import { optionalAuthenticate } from '../../middlewares/optional-authenticate.middleware.js';
import { authorize } from '../../middlewares/authorize.middleware.js';
import { validateRequest } from '../../middlewares/validate-request.middleware.js';
import { PERMISSIONS } from '../../shared/constants/permissions.js';
import { asyncHandler } from '../../shared/utils/http-response.js';

const router = Router();
const empty = z.object({}).passthrough();
const validate = (body = empty, params = empty, query = empty) => validateRequest(z.object({ body, params, query }));
const idParams = z.object({ id: z.coerce.number().int().positive() });
const stepParams = z.object({ stepId: z.coerce.number().int().positive() });
const choiceParams = z.object({ choiceId: z.coerce.number().int().positive() });
router.get('/scenarios', optionalAuthenticate, asyncHandler(scenariosController.list));
router.get('/scenarios/:id', optionalAuthenticate, validate(empty, idParams), asyncHandler(scenariosController.get));
router.post('/scenarios', authenticate, authorize(PERMISSIONS.SCENARIOS_MANAGE, PERMISSIONS.CONTENT_MANAGE), validate(z.object({
  lessonId: z.number().int().positive(),
  scenarioCode: z.string().trim().min(1).max(100),
  translations: z.array(z.object({
    languageCode: z.enum(['en', 'am', 'om']),
    title: z.string().trim().min(1),
    opening_context: z.string().min(1),
    learning_objective: z.string().optional(),
  })).min(1),
}).strict()), asyncHandler(scenariosController.create));
router.patch('/scenarios/:id', authenticate, authorize(PERMISSIONS.SCENARIOS_MANAGE, PERMISSIONS.CONTENT_MANAGE), validate(z.object({
  lessonId: z.number().int().positive().optional(),
  scenarioCode: z.string().trim().min(1).max(100).optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  translations: z.array(z.object({
    languageCode: z.enum(['en', 'am', 'om']),
    title: z.string().trim().min(1),
    opening_context: z.string().min(1),
    learning_objective: z.string().optional(),
  })).optional(),
}).strict(), idParams), asyncHandler(scenariosController.update));
router.delete('/scenarios/:id', authenticate, authorize(PERMISSIONS.SCENARIOS_MANAGE, PERMISSIONS.CONTENT_MANAGE), validate(empty, idParams), asyncHandler(scenariosController.archive));
router.get('/scenarios/:id/steps', optionalAuthenticate, validate(empty, idParams), asyncHandler(scenariosController.listSteps));
router.post('/scenarios/:id/steps', authenticate, authorize(PERMISSIONS.SCENARIOS_MANAGE, PERMISSIONS.CONTENT_MANAGE), validate(z.object({
  sequenceNo: z.number().int().nonnegative(),
  stepType: z.enum(['question', 'information', 'outcome']).optional(),
  isTerminal: z.boolean().optional(),
  translations: z.array(z.object({
    languageCode: z.enum(['en', 'am', 'om']),
    prompt_text: z.string().min(1),
    explanation_text: z.string().optional(),
  })).min(1),
}).strict(), idParams), asyncHandler(scenariosController.createStep));
router.patch('/scenario-steps/:stepId', authenticate, authorize(PERMISSIONS.SCENARIOS_MANAGE, PERMISSIONS.CONTENT_MANAGE), validate(z.object({
  sequenceNo: z.number().int().nonnegative().optional(),
  stepType: z.enum(['question', 'information', 'outcome']).optional(),
  isTerminal: z.boolean().optional(),
  translations: z.array(z.object({
    languageCode: z.enum(['en', 'am', 'om']),
    prompt_text: z.string().min(1),
    explanation_text: z.string().optional(),
  })).optional(),
}).strict(), stepParams), asyncHandler(scenariosController.updateStep));
router.delete('/scenario-steps/:stepId', authenticate, authorize(PERMISSIONS.SCENARIOS_MANAGE, PERMISSIONS.CONTENT_MANAGE), validate(empty, stepParams), asyncHandler(scenariosController.deleteStep));

router.post('/scenario-steps/:stepId/choices', authenticate, authorize(PERMISSIONS.SCENARIOS_MANAGE, PERMISSIONS.CONTENT_MANAGE), validate(z.object({
  sequenceNo: z.number().int().nonnegative(),
  nextStepId: z.number().int().positive().nullable().optional(),
  scoreDelta: z.number().optional(),
  isRecommended: z.boolean().optional(),
  translations: z.array(z.object({
    languageCode: z.enum(['en', 'am', 'om']),
    choice_text: z.string().min(1),
    feedback_text: z.string().optional(),
  })).min(1),
}).strict(), stepParams), asyncHandler(scenariosController.createChoice));
router.patch('/scenario-choices/:choiceId', authenticate, authorize(PERMISSIONS.SCENARIOS_MANAGE, PERMISSIONS.CONTENT_MANAGE), validate(z.object({
  sequenceNo: z.number().int().nonnegative().optional(),
  nextStepId: z.number().int().positive().nullable().optional(),
  scoreDelta: z.number().optional(),
  isRecommended: z.boolean().optional(),
  translations: z.array(z.object({
    languageCode: z.enum(['en', 'am', 'om']),
    choice_text: z.string().min(1),
    feedback_text: z.string().optional(),
  })).optional(),
}).strict(), choiceParams), asyncHandler(scenariosController.updateChoice));
router.delete('/scenario-choices/:choiceId', authenticate, authorize(PERMISSIONS.SCENARIOS_MANAGE, PERMISSIONS.CONTENT_MANAGE), validate(empty, choiceParams), asyncHandler(scenariosController.deleteChoice));

router.get('/scenario-attempts', authenticate, asyncHandler(scenariosController.history));
router.get('/scenario-progress', authenticate, asyncHandler(scenariosController.progress));
router.get('/scenario-history', authenticate, asyncHandler(scenariosController.history));
router.post('/scenarios/:id/start', authenticate, validate(empty, idParams), asyncHandler(scenariosController.start));
router.get('/scenario-attempts/:id', authenticate, validate(empty, idParams), asyncHandler(scenariosController.getAttempt));
router.get('/scenario-attempts/:id/result', authenticate, validate(empty, idParams), asyncHandler(scenariosController.getAttempt));
router.post('/scenario-attempts/:id/respond', authenticate, validate(z.object({
  choiceId: z.number().int().positive(),
}), idParams), asyncHandler(scenariosController.respond));
router.post('/scenario-attempts/:id/complete', authenticate, validate(empty, idParams), asyncHandler(scenariosController.complete));
router.post('/scenario-attempts/:id/abandon', authenticate, validate(empty, idParams), asyncHandler(scenariosController.abandon));

export default router;
