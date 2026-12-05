import { Router } from 'express';
import { z } from 'zod';
import { serviceDirectoryController } from './service-directory.controller.js';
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
const manage = authorize(PERMISSIONS.SERVICES_MANAGE);
const langQuery = z.object({ lang: z.enum(LANGUAGES).optional() }).passthrough();

const translationSchema = z.object({
  languageCode: z.enum(LANGUAGES),
  name: z.string().trim().min(1).optional(),
  description: z.string().optional(),
});
const locationTranslation = z.object({
  languageCode: z.enum(LANGUAGES),
  access_information: z.string().optional(),
  service_notes: z.string().optional(),
});
const contactSchema = z.object({
  contactType: z.enum(['phone', 'email', 'hotline', 'website']),
  contactValue: z.string().trim().min(1).max(500),
  isPublic: z.boolean().optional(),
  notes: z.string().max(1000).optional(),
});
const locationSchema = z.object({
  locationName: z.string().trim().max(200).optional(),
  region: z.string().trim().max(200).optional(),
  zone: z.string().trim().max(200).optional(),
  woreda: z.string().trim().max(200).optional(),
  city: z.string().trim().max(200).optional(),
  address: z.string().max(2000).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  lastConfirmedAt: z.string().optional(),
  translations: z.array(locationTranslation).optional(),
  contacts: z.array(contactSchema).optional(),
});
const providerBody = z.object({
  organizationId: z.coerce.number().int().positive().optional(),
  translations: z.array(translationSchema).min(1),
  categoryIds: z.array(z.coerce.number().int().positive()).optional(),
  locations: z.array(locationSchema).optional(),
}).strict();

router.get('/service-categories', optionalAuthenticate, validate(empty, empty, langQuery), asyncHandler(serviceDirectoryController.listCategories));
router.post('/service-categories', authenticate, manage, validate(z.object({
  code: z.string().trim().min(1).max(100),
  translations: z.array(translationSchema).min(1),
}).strict()), asyncHandler(serviceDirectoryController.createCategory));
router.patch('/service-categories/:id', authenticate, manage, validate(z.object({
  code: z.string().trim().min(1).max(100).optional(),
  translations: z.array(translationSchema).optional(),
}).strict(), idParams), asyncHandler(serviceDirectoryController.updateCategory));

router.get('/services', optionalAuthenticate, validate(empty, empty, z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  lang: z.enum(LANGUAGES).optional(),
  search: z.string().trim().max(200).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  region: z.string().trim().max(200).optional(),
  city: z.string().trim().max(200).optional(),
  organizationId: z.coerce.number().int().positive().optional(),
  status: z.enum(['unverified', 'pending', 'verified', 'suspended']).optional(),
  includeAll: z.enum(['true', 'false']).optional(),
}).passthrough()), asyncHandler(serviceDirectoryController.listProviders));
router.post('/services', authenticate, validate(providerBody), asyncHandler(serviceDirectoryController.createProvider));
router.get('/services/:id', optionalAuthenticate, validate(empty, idParams, langQuery), asyncHandler(serviceDirectoryController.getProvider));
router.patch('/services/:id', authenticate, validate(providerBody.partial().extend({
  translations: z.array(translationSchema).optional(),
}).strict(), idParams), asyncHandler(serviceDirectoryController.updateProvider));
router.post('/services/:id/verification', authenticate, manage, validate(z.object({
  status: z.enum(['verified', 'rejected', 'needs_update', 'suspended', 'unverified']),
  notes: z.string().trim().max(2000).optional(),
}).strict(), idParams), asyncHandler(serviceDirectoryController.setVerificationStatus));
router.get('/services/:id/verifications', authenticate, manage, validate(empty, idParams), asyncHandler(serviceDirectoryController.verificationHistory));

export default router;
