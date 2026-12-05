import { Router } from 'express';
import { z } from 'zod';
import { contentController } from './content.controller.js';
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
const translation = z.object({
  languageCode: z.enum(['en', 'am', 'om']),
  headline: z.string().trim().min(1).optional(),
  body: z.string().optional(),
  call_to_action_label: z.string().optional(),
  call_to_action_url: z.string().url().optional(),
  name: z.string().trim().min(1).optional(),
  description: z.string().optional(),
}).passthrough();

router.get('/homepage', asyncHandler(contentController.homepage));
router.get('/homepage/banners', optionalAuthenticate, asyncHandler(contentController.banners));
router.get('/homepage/banners/:id', optionalAuthenticate, validate(empty, idParams), asyncHandler(contentController.banner));
router.post('/homepage/banners', authenticate, authorize(PERMISSIONS.CONTENT_MANAGE), validate(z.object({
  code: z.string().trim().min(1).max(100),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  sequenceNo: z.number().int().nonnegative().optional(),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
  desktopImageFileId: z.number().int().positive().nullable().optional(),
  mobileImageFileId: z.number().int().positive().nullable().optional(),
  translations: z.array(translation).min(1),
}).strict()), asyncHandler(contentController.createBanner));
router.patch('/homepage/banners/:id', authenticate, authorize(PERMISSIONS.CONTENT_MANAGE), validate(z.object({
  status: z.enum(['draft', 'published', 'archived']).optional(),
  sequenceNo: z.number().int().nonnegative().optional(),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
  desktopImageFileId: z.number().int().positive().nullable().optional(),
  mobileImageFileId: z.number().int().positive().nullable().optional(),
  translations: z.array(translation).optional(),
}).strict(), idParams), asyncHandler(contentController.updateBanner));
router.delete('/homepage/banners/:id', authenticate, authorize(PERMISSIONS.CONTENT_MANAGE), validate(empty, idParams), asyncHandler(contentController.deleteBanner));

router.get('/homepage/featured-content', optionalAuthenticate, asyncHandler(contentController.featured));
router.post('/homepage/featured-content', authenticate, authorize(PERMISSIONS.CONTENT_MANAGE), validate(z.object({
  lessonId: z.number().int().positive(),
  sequenceNo: z.number().int().nonnegative().optional(),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
}).strict()), asyncHandler(contentController.createFeatured));
router.patch('/homepage/featured-content/:id', authenticate, authorize(PERMISSIONS.CONTENT_MANAGE), validate(z.object({
  lessonId: z.number().int().positive().optional(),
  sequenceNo: z.number().int().nonnegative().optional(),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
}).strict(), idParams), asyncHandler(contentController.updateFeatured));
router.delete('/homepage/featured-content/:id', authenticate, authorize(PERMISSIONS.CONTENT_MANAGE), validate(empty, idParams), asyncHandler(contentController.deleteFeatured));

router.get('/content/categories', optionalAuthenticate, asyncHandler(contentController.categories));
router.get('/content/categories/:id', optionalAuthenticate, validate(empty, idParams), asyncHandler(contentController.category));
router.post('/content/categories', authenticate, authorize(PERMISSIONS.CONTENT_MANAGE), validate(z.object({
  code: z.string().trim().min(1).max(100),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
  translations: z.array(z.object({
    languageCode: z.enum(['en', 'am', 'om']),
    name: z.string().trim().min(1),
    description: z.string().optional(),
  })).min(1),
}).strict()), asyncHandler(contentController.createCategory));
router.patch('/content/categories/:id', authenticate, authorize(PERMISSIONS.CONTENT_MANAGE), validate(z.object({
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
  translations: z.array(z.object({
    languageCode: z.enum(['en', 'am', 'om']),
    name: z.string().trim().min(1),
    description: z.string().optional(),
  })).optional(),
}).strict(), idParams), asyncHandler(contentController.updateCategory));
router.delete('/content/categories/:id', authenticate, authorize(PERMISSIONS.CONTENT_MANAGE), validate(empty, idParams), asyncHandler(contentController.deleteCategory));

export default router;
