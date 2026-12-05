import { Router } from 'express';
import { z } from 'zod';
import { eventController } from './event.controller.js';
import { authenticate } from '../../middlewares/authenticate.middleware.js';
import { optionalAuthenticate } from '../../middlewares/optional-authenticate.middleware.js';
import { validateRequest } from '../../middlewares/validate-request.middleware.js';
import { LANGUAGES } from '../../shared/constants/permissions.js';
import { asyncHandler } from '../../shared/utils/http-response.js';

const router = Router();
const empty = z.object({}).passthrough();
const validate = (body = empty, params = empty, query = empty) => validateRequest(z.object({ body, params, query }));
const idParams = z.object({ id: z.coerce.number().int().positive() });
const langQuery = z.object({ lang: z.enum(LANGUAGES).optional() }).passthrough();

const eventTranslation = z.object({
  languageCode: z.enum(LANGUAGES),
  title: z.string().trim().min(1),
  description: z.string().optional(),
});
const locationSchema = z.object({
  venueName: z.string().trim().max(300).optional(),
  address: z.string().max(2000).optional(),
  region: z.string().trim().max(200).optional(),
  city: z.string().trim().max(200).optional(),
  meetingUrl: z.string().url().optional(),
  accessInformation: z.string().max(2000).optional(),
});
const eventBody = z.object({
  organizationId: z.coerce.number().int().positive().optional(),
  type: z.enum(['awareness', 'training', 'workshop', 'meeting']),
  format: z.enum(['in_person', 'online', 'hybrid']),
  startsAt: z.string().min(1),
  endsAt: z.string().min(1),
  capacity: z.number().int().positive().optional(),
  status: z.enum(['draft', 'published', 'cancelled', 'completed']).optional(),
  translations: z.array(eventTranslation).min(1),
  location: locationSchema.optional(),
}).strict();
const eventPatch = eventBody.partial().extend({
  translations: z.array(eventTranslation).optional(),
}).strict();

router.get('/events', optionalAuthenticate, validate(empty, empty, z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  lang: z.enum(LANGUAGES).optional(),
  type: z.enum(['awareness', 'training', 'workshop', 'meeting']).optional(),
  format: z.enum(['in_person', 'online', 'hybrid']).optional(),
  status: z.enum(['draft', 'published', 'cancelled', 'completed']).optional(),
  organizationId: z.coerce.number().int().positive().optional(),
  upcoming: z.enum(['true', 'false']).optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  search: z.string().trim().max(200).optional(),
  region: z.string().trim().max(200).optional(),
  city: z.string().trim().max(200).optional(),
}).passthrough()), asyncHandler(eventController.listEvents));
router.post('/events', authenticate, validate(eventBody), asyncHandler(eventController.createEvent));
router.get('/events/me/registrations', authenticate, validate(empty, empty, z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  status: z.enum(['registered', 'cancelled', 'waitlisted']).optional(),
}).passthrough()), asyncHandler(eventController.myRegistrations));
router.get('/events/:id', optionalAuthenticate, validate(empty, idParams, langQuery), asyncHandler(eventController.getEvent));
router.patch('/events/:id', authenticate, validate(eventPatch, idParams), asyncHandler(eventController.updateEvent));
router.delete('/events/:id', authenticate, validate(empty, idParams), asyncHandler(eventController.deleteEvent));

router.post('/events/:id/registrations', authenticate, validate(empty, idParams), asyncHandler(eventController.register));
router.delete('/events/:id/registrations/me', authenticate, validate(empty, idParams), asyncHandler(eventController.cancelRegistration));
router.get('/events/:id/participants', authenticate, validate(empty, idParams, z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  status: z.enum(['registered', 'cancelled', 'waitlisted']).optional(),
}).passthrough()), asyncHandler(eventController.listParticipants));
router.post('/events/:id/attendance', authenticate, validate(z.object({
  userId: z.coerce.number().int().positive(),
  status: z.enum(['attended', 'absent', 'excused']),
}).strict(), idParams), asyncHandler(eventController.recordAttendance));
router.post('/events/:id/feedback', authenticate, validate(z.object({
  rating: z.number().int().min(1).max(5).optional(),
  feedbackText: z.string().max(5000).optional(),
}).strict(), idParams), asyncHandler(eventController.submitFeedback));

router.get('/events/:id/facilitators', authenticate, validate(empty, idParams), asyncHandler(eventController.listFacilitators));
router.post('/events/:id/facilitators', authenticate, validate(z.object({
  userId: z.coerce.number().int().positive(),
  role: z.string().trim().max(100).optional(),
}).strict(), idParams), asyncHandler(eventController.addFacilitator));
router.delete('/events/:id/facilitators/:userId', authenticate, validate(empty, z.object({
  id: z.coerce.number().int().positive(),
  userId: z.coerce.number().int().positive(),
})), asyncHandler(eventController.removeFacilitator));

router.get('/events/:id/materials', authenticate, validate(empty, idParams), asyncHandler(eventController.listMaterials));
router.post('/events/:id/materials', authenticate, validate(z.object({
  fileId: z.coerce.number().int().positive(),
  materialType: z.enum(['agenda', 'handout', 'presentation', 'recording', 'other']),
}).strict(), idParams), asyncHandler(eventController.addMaterial));
router.delete('/event-materials/:id', authenticate, validate(empty, idParams), asyncHandler(eventController.removeMaterial));

export default router;
