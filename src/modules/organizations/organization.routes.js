import { Router } from 'express';
import { z } from 'zod';
import { organizationController } from './organization.controller.js';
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
const manage = authorize(PERMISSIONS.ORGANIZATIONS_MANAGE);
const paginationQuery = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  lang: z.enum(LANGUAGES).optional(),
}).passthrough();

const programTranslation = z.object({
  languageCode: z.enum(LANGUAGES),
  title: z.string().trim().min(1),
  description: z.string().optional(),
});
const programBody = z.object({
  programCode: z.string().trim().min(1).max(100),
  status: z.enum(['draft', 'active', 'completed', 'cancelled', 'archived']).optional(),
  startsOn: z.string().optional(),
  endsOn: z.string().optional(),
  translations: z.array(programTranslation).min(1),
  eventIds: z.array(z.coerce.number().int().positive()).optional(),
  challengeTemplateIds: z.array(z.coerce.number().int().positive()).optional(),
}).strict();
const programPatch = programBody.partial().extend({
  translations: z.array(programTranslation).optional(),
}).strict();

// Organization types
router.get('/organization-types', optionalAuthenticate, validate(empty, empty, empty), asyncHandler(organizationController.listTypes));
router.post('/organization-types', authenticate, manage, validate(z.object({
  code: z.string().trim().min(1).max(100),
  name: z.string().trim().min(1).max(200),
}).strict()), asyncHandler(organizationController.createType));
router.patch('/organization-types/:id', authenticate, manage, validate(z.object({
  code: z.string().trim().min(1).max(100).optional(),
  name: z.string().trim().min(1).max(200).optional(),
}).strict(), idParams), asyncHandler(organizationController.updateType));

// Organizations
router.get('/organizations', optionalAuthenticate, validate(empty, empty, paginationQuery.extend({
  status: z.enum(['pending', 'active', 'suspended', 'closed']).optional(),
  typeId: z.coerce.number().int().positive().optional(),
  search: z.string().trim().max(200).optional(),
  mine: z.enum(['true', 'false']).optional(),
})), asyncHandler(organizationController.listOrganizations));
router.post('/organizations', authenticate, validate(z.object({
  organizationTypeId: z.coerce.number().int().positive(),
  legalName: z.string().trim().min(1).max(300),
  displayName: z.string().trim().min(1).max(200),
  description: z.string().max(5000).optional(),
  email: z.string().email().optional(),
  phone: z.string().trim().max(50).optional(),
  websiteUrl: z.string().url().optional(),
}).strict()), asyncHandler(organizationController.createOrganization));
router.get('/organizations/roles', authenticate, validate(empty, empty, empty), asyncHandler(organizationController.listOrgRoles));
router.get('/organizations/:id', optionalAuthenticate, validate(empty, idParams, z.object({ lang: z.enum(LANGUAGES).optional() }).passthrough()), asyncHandler(organizationController.getOrganization));
router.patch('/organizations/:id', authenticate, validate(z.object({
  organizationTypeId: z.coerce.number().int().positive().optional(),
  legalName: z.string().trim().min(1).max(300).optional(),
  displayName: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(5000).optional(),
  email: z.string().email().optional(),
  phone: z.string().trim().max(50).optional(),
  websiteUrl: z.string().url().optional(),
}).strict(), idParams), asyncHandler(organizationController.updateOrganization));
router.post('/organizations/:id/status', authenticate, manage, validate(z.object({
  status: z.enum(['pending', 'active', 'suspended', 'closed']),
}).strict(), idParams), asyncHandler(organizationController.setOrganizationStatus));

// Members
router.get('/organizations/:id/members', authenticate, validate(empty, idParams, paginationQuery.extend({
  status: z.enum(['active', 'invited', 'suspended', 'removed']).optional(),
})), asyncHandler(organizationController.listMembers));
router.post('/organizations/:id/members', authenticate, validate(z.object({
  userId: z.coerce.number().int().positive(),
  organizationRoleId: z.coerce.number().int().positive(),
}).strict(), idParams), asyncHandler(organizationController.addMember));
router.patch('/organizations/:id/members/:memberId', authenticate, validate(z.object({
  organizationRoleId: z.coerce.number().int().positive().optional(),
  membershipStatus: z.enum(['active', 'invited', 'suspended', 'removed']).optional(),
}).strict(), z.object({
  id: z.coerce.number().int().positive(),
  memberId: z.coerce.number().int().positive(),
})), asyncHandler(organizationController.updateMember));
router.delete('/organizations/:id/members/:memberId', authenticate, validate(empty, z.object({
  id: z.coerce.number().int().positive(),
  memberId: z.coerce.number().int().positive(),
})), asyncHandler(organizationController.removeMember));

// Branding
router.get('/organizations/:id/branding', authenticate, validate(empty, idParams), asyncHandler(organizationController.getBranding));
router.put('/organizations/:id/branding', authenticate, validate(z.object({
  logoFileId: z.coerce.number().int().positive().optional(),
  primaryColor: z.string().trim().max(20).optional(),
  secondaryColor: z.string().trim().max(20).optional(),
  customDomain: z.string().trim().max(255).optional(),
}).strict(), idParams), asyncHandler(organizationController.upsertBranding));

// Programs
router.get('/organizations/:id/programs', authenticate, validate(empty, idParams, paginationQuery.extend({
  status: z.enum(['draft', 'active', 'completed', 'cancelled', 'archived']).optional(),
})), asyncHandler(organizationController.listPrograms));
router.post('/organizations/:id/programs', authenticate, validate(programBody, idParams), asyncHandler(organizationController.createProgram));
router.get('/organization-programs/:id', authenticate, validate(empty, idParams, z.object({ lang: z.enum(LANGUAGES).optional() }).passthrough()), asyncHandler(organizationController.getProgram));
router.patch('/organization-programs/:id', authenticate, validate(programPatch, idParams), asyncHandler(organizationController.updateProgram));
router.delete('/organization-programs/:id', authenticate, validate(empty, idParams), asyncHandler(organizationController.deleteProgram));
router.post('/organization-programs/:id/participants', authenticate, validate(z.object({
  userId: z.coerce.number().int().positive(),
}).strict(), idParams), asyncHandler(organizationController.addParticipant));
router.delete('/organization-programs/:id/participants/:userId', authenticate, validate(empty, z.object({
  id: z.coerce.number().int().positive(),
  userId: z.coerce.number().int().positive(),
})), asyncHandler(organizationController.removeParticipant));
router.get('/organization-programs/:id/participants', authenticate, validate(empty, idParams, paginationQuery.extend({
  status: z.enum(['active', 'completed', 'withdrawn']).optional(),
})), asyncHandler(organizationController.listParticipants));

// Impact reports
router.post('/organizations/:id/impact-reports', authenticate, validate(z.object({
  periodStart: z.string().min(1),
  periodEnd: z.string().min(1),
  reportFileId: z.coerce.number().int().positive().optional(),
}).strict(), idParams), asyncHandler(organizationController.createImpactReport));
router.get('/organizations/:id/impact-reports', authenticate, validate(empty, idParams), asyncHandler(organizationController.listImpactReports));

// Partnerships
router.post('/organizations/:id/partnership-applications', authenticate, validate(z.object({
  proposedPurpose: z.string().trim().min(1).max(10000),
}).strict(), idParams), asyncHandler(organizationController.submitPartnershipApplication));
router.get('/partnership-applications', authenticate, validate(empty, empty, paginationQuery.extend({
  status: z.enum(['pending', 'approved', 'rejected', 'withdrawn']).optional(),
  organizationId: z.coerce.number().int().positive().optional(),
})), asyncHandler(organizationController.listPartnershipApplications));
router.post('/partnership-applications/:id/review', authenticate, manage, validate(z.object({
  decision: z.enum(['approve', 'reject']),
  reviewNote: z.string().trim().max(2000).optional(),
  startsOn: z.string().optional(),
  endsOn: z.string().optional(),
}).strict(), idParams), asyncHandler(organizationController.reviewPartnershipApplication));
router.get('/organizations/:id/partnerships', authenticate, validate(empty, idParams), asyncHandler(organizationController.listPartnerships));
router.patch('/partnerships/:id', authenticate, validate(z.object({
  status: z.enum(['active', 'paused', 'expired', 'terminated']).optional(),
  startsOn: z.string().optional(),
  endsOn: z.string().optional(),
  agreementFileId: z.coerce.number().int().positive().optional(),
}).strict(), idParams), asyncHandler(organizationController.updatePartnership));

export default router;
