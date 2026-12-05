import { billingService } from './billing.service.js';
import { sendSuccess } from '../../shared/utils/http-response.js';

export const billingController = {
  listPlans: (request, response) => billingService.listPlans(request.query, request.user).then((result) => sendSuccess(response, result.data, result.meta)),
  getPlan: (request, response) => billingService.getPlan(request.validated.params.id).then((data) => sendSuccess(response, data)),
  createPlan: (request, response) => billingService.createPlan(request.validated.body).then((data) => sendSuccess(response, data, {}, 201)),
  updatePlan: (request, response) => billingService.updatePlan(request.validated.params.id, request.validated.body).then((data) => sendSuccess(response, data)),

  listCurrencies: (_request, response) => billingService.listCurrencies().then((data) => sendSuccess(response, data)),
  listRevenueCategories: (_request, response) => billingService.listRevenueCategories().then((data) => sendSuccess(response, data)),

  subscribe: (request, response) => billingService.subscribe(request.user, request.validated.body, request).then((data) => sendSuccess(response, data, {}, 201)),
  listSubscriptions: (request, response) => billingService.listSubscriptions(request.user, request.query).then((result) => sendSuccess(response, result.data, result.meta)),
  getSubscription: (request, response) => billingService.getSubscription(request.validated.params.id, request.user).then((data) => sendSuccess(response, data)),
  cancelSubscription: (request, response) => billingService.cancelSubscription(request.validated.params.id, request.user, request).then((data) => sendSuccess(response, data)),

  listInvoices: (request, response) => billingService.listInvoices(request.user, request.query).then((result) => sendSuccess(response, result.data, result.meta)),
  getInvoice: (request, response) => billingService.getInvoice(request.validated.params.id, request.user).then((data) => sendSuccess(response, data)),
  setInvoiceStatus: (request, response) => billingService.setInvoiceStatus(request.validated.params.id, request.user, request.validated.body.status, request).then((data) => sendSuccess(response, data)),

  recordPayment: (request, response) => billingService.recordPayment(request.user, request.validated.body, request).then((data) => sendSuccess(response, data, {}, 201)),
  listPayments: (request, response) => billingService.listPayments(request.user, request.query).then((result) => sendSuccess(response, result.data, result.meta)),

  listSponsorships: (request, response) => billingService.listSponsorships(request.user, request.query).then((result) => sendSuccess(response, result.data, result.meta)),
  getSponsorship: (request, response) => billingService.getSponsorship(request.validated.params.id, request.user).then((data) => sendSuccess(response, data)),
  createSponsorship: (request, response) => billingService.createSponsorship(request.user, request.validated.body, request).then((data) => sendSuccess(response, data, {}, 201)),
  updateSponsorship: (request, response) => billingService.updateSponsorship(request.validated.params.id, request.user, request.validated.body, request).then((data) => sendSuccess(response, data)),
};
