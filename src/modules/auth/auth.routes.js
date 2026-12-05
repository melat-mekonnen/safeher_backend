import { Router } from 'express';
import { z } from 'zod';
import { authController } from './auth.controller.js';
import { authenticate } from '../../middlewares/authenticate.middleware.js';
import { validateRequest } from '../../middlewares/validate-request.middleware.js';
import { asyncHandler } from '../../shared/utils/http-response.js';

const router = Router();
const empty = z.object({}).passthrough();
const validateBody = (body) => validateRequest(z.object({ body, params: empty, query: empty }));

router.post('/register', validateBody(z.object({
  displayName: z.string().trim().min(1).max(200),
  email: z.string().email().optional(),
  phone: z.string().trim().min(5).max(40).optional(),
  password: z.string().min(12).max(128),
  languageCode: z.enum(['en', 'am', 'om']).optional(),
}).refine((value) => value.email || value.phone, 'Email or phone is required')), asyncHandler(authController.register));
router.post('/login', validateBody(z.object({
  identifier: z.string().trim().min(3),
  password: z.string().min(1),
})), asyncHandler(authController.login));
router.post('/refresh', validateBody(z.object({ refreshToken: z.string().min(1) })), asyncHandler(authController.refresh));
router.post('/logout', authenticate, asyncHandler(authController.logout));
router.get('/me', authenticate, asyncHandler(authController.me));
router.post('/forgot-password', validateBody(z.object({ email: z.string().email() })), asyncHandler(authController.forgotPassword));
router.post('/reset-password', validateBody(z.object({
  token: z.string().min(1),
  newPassword: z.string().min(12).max(128),
})), asyncHandler(authController.resetPassword));
router.patch('/change-password', authenticate, validateBody(z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(12).max(128),
})), asyncHandler(authController.changePassword));

export default router;
