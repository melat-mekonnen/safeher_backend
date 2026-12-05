import { Router } from 'express';
import { z } from 'zod';
import { analyticsController } from './analytics.controller.js';
import { authenticate } from '../../middlewares/authenticate.middleware.js';
import { validateRequest } from '../../middlewares/validate-request.middleware.js';
import { asyncHandler } from '../../shared/utils/http-response.js';

const router = Router();
const empty = z.object({}).passthrough();
const validate = (body = empty, params = empty, query = empty) => validateRequest(z.object({ body, params, query }));
const idParams = z.object({ id: z.coerce.number().int().positive() });
const rangeQuery = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
}).passthrough();

router.get('/analytics/overview', authenticate, validate(empty, empty, rangeQuery), asyncHandler(analyticsController.overview));
router.get('/analytics/users', authenticate, validate(empty, empty, rangeQuery), asyncHandler(analyticsController.users));
router.get('/analytics/community', authenticate, validate(empty, empty, rangeQuery), asyncHandler(analyticsController.community));
router.get('/analytics/learning', authenticate, validate(empty, empty, rangeQuery), asyncHandler(analyticsController.learning));
router.get('/analytics/challenges', authenticate, validate(empty, empty, rangeQuery), asyncHandler(analyticsController.challenges));
router.get('/analytics/events', authenticate, validate(empty, empty, rangeQuery), asyncHandler(analyticsController.events));
router.get('/analytics/organizations', authenticate, validate(empty, empty, rangeQuery), asyncHandler(analyticsController.organizations));
router.get('/analytics/engagement', authenticate, validate(empty, empty, rangeQuery), asyncHandler(analyticsController.engagement));
router.get('/analytics/subscriptions', authenticate, validate(empty, empty, rangeQuery), asyncHandler(analyticsController.subscriptions));
router.get('/analytics/organizations/:id', authenticate, validate(empty, idParams, rangeQuery), asyncHandler(analyticsController.organizationScope));

export default router;
