import { Router } from 'express';
import { z } from 'zod';
import { billingController } from './billing.controller.js';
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
const billingManage = authorize(PERMISSIONS.BILLING_MANAGE, PERMISSIONS.SPONSORSHIPS_MANAGE);
const paginationQuery = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
}).passthrough();

const priceSchema = z.object({
  currencyCode: z.string().trim().min(2).max(10),
  billingPeriod: z.enum(['monthly', 'quarterly', 'yearly']),
  amount: z.number().positive(),
  effectiveFrom: z.string().optional(),
  effectiveTo: z.string().optional(),
});
const planBody = z.object({
  code: z.string().trim().min(1).max(100),
  name: z.string().trim().min(1).max(200),
  description: z.string().max(5000).optional(),
  memberLimit: z.number().int().positive().optional(),
  isActive: z.boolean().optional(),
  prices: z.array(priceSchema).optional(),
}).strict();

// Plans, currencies, revenue categories
router.get('/subscription-plans', optionalAuthenticate, validate(empty, empty, paginationQuery.extend({
  search: z.string().trim().max(200).optional(),
  includeInactive: z.enum(['true', 'false']).optional(),
})), asyncHandler(billingController.listPlans));
router.post('/subscription-plans', authenticate, billingManage, validate(planBody), asyncHandler(billingController.createPlan));
router.get('/subscription-plans/:id', optionalAuthenticate, validate(empty, idParams), asyncHandler(billingController.getPlan));
router.patch('/subscription-plans/:id', authenticate, billingManage, validate(planBody.partial().strict(), idParams), asyncHandler(billingController.updatePlan));
router.get('/currencies', optionalAuthenticate, validate(empty, empty, empty), asyncHandler(billingController.listCurrencies));
router.get('/revenue-categories', authenticate, billingManage, validate(empty, empty, empty), asyncHandler(billingController.listRevenueCategories));

// Subscriptions
router.post('/subscriptions', authenticate, validate(z.object({
  organizationId: z.coerce.number().int().positive(),
  planPriceId: z.coerce.number().int().positive(),
}).strict()), asyncHandler(billingController.subscribe));
router.get('/subscriptions', authenticate, validate(empty, empty, paginationQuery.extend({
  organizationId: z.coerce.number().int().positive().optional(),
  status: z.enum(['pending', 'active', 'past_due', 'cancelled', 'expired']).optional(),
})), asyncHandler(billingController.listSubscriptions));
router.get('/subscriptions/:id', authenticate, validate(empty, idParams), asyncHandler(billingController.getSubscription));
router.post('/subscriptions/:id/cancel', authenticate, validate(empty, idParams), asyncHandler(billingController.cancelSubscription));

// Invoices
router.get('/invoices', authenticate, validate(empty, empty, paginationQuery.extend({
  organizationId: z.coerce.number().int().positive().optional(),
  status: z.enum(['draft', 'issued', 'partially_paid', 'paid', 'void', 'overdue']).optional(),
})), asyncHandler(billingController.listInvoices));
router.get('/invoices/:id', authenticate, validate(empty, idParams), asyncHandler(billingController.getInvoice));
router.post('/invoices/:id/status', authenticate, billingManage, validate(z.object({
  status: z.enum(['draft', 'issued', 'partially_paid', 'paid', 'void', 'overdue']),
}).strict(), idParams), asyncHandler(billingController.setInvoiceStatus));

// Payments
router.post('/payments', authenticate, validate(z.object({
  invoiceId: z.coerce.number().int().positive(),
  amount: z.number().positive(),
  currencyId: z.coerce.number().int().positive().optional(),
  provider: z.enum(['chapa', 'telebirr', 'bank_transfer', 'manual']).optional(),
  providerTransactionId: z.string().trim().max(255).optional(),
  status: z.enum(['pending', 'successful']).optional(),
}).strict()), asyncHandler(billingController.recordPayment));
router.get('/payments', authenticate, validate(empty, empty, paginationQuery.extend({
  invoiceId: z.coerce.number().int().positive().optional(),
  status: z.enum(['pending', 'successful', 'failed', 'refunded']).optional(),
})), asyncHandler(billingController.listPayments));

// Sponsorships
router.get('/sponsorships', authenticate, validate(empty, empty, paginationQuery.extend({
  organizationId: z.coerce.number().int().positive().optional(),
  status: z.enum(['proposed', 'approved', 'active', 'completed', 'cancelled']).optional(),
})), asyncHandler(billingController.listSponsorships));
router.post('/sponsorships', authenticate, validate(z.object({
  organizationId: z.coerce.number().int().positive(),
  title: z.string().trim().min(1).max(300),
  description: z.string().max(10000).optional(),
  agreedAmount: z.number().positive(),
  currencyId: z.coerce.number().int().positive(),
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
  eventIds: z.array(z.coerce.number().int().positive()).optional(),
  challengeTemplateIds: z.array(z.coerce.number().int().positive()).optional(),
}).strict()), asyncHandler(billingController.createSponsorship));
router.get('/sponsorships/:id', authenticate, validate(empty, idParams), asyncHandler(billingController.getSponsorship));
router.patch('/sponsorships/:id', authenticate, validate(z.object({
  title: z.string().trim().min(1).max(300).optional(),
  description: z.string().max(10000).optional(),
  agreedAmount: z.number().positive().optional(),
  status: z.enum(['proposed', 'approved', 'active', 'completed', 'cancelled']).optional(),
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
  eventIds: z.array(z.coerce.number().int().positive()).optional(),
  challengeTemplateIds: z.array(z.coerce.number().int().positive()).optional(),
}).strict(), idParams), asyncHandler(billingController.updateSponsorship));

export default router;
