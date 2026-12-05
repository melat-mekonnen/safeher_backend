import { analyticsService } from './analytics.service.js';
import { sendSuccess } from '../../shared/utils/http-response.js';

// Thin controller; authorization and aggregation live in the service.
export const analyticsController = {
  overview: (request, response) => analyticsService.overview(request.query, request.user).then((data) => sendSuccess(response, data)),
  users: (request, response) => analyticsService.users(request.query, request.user).then((data) => sendSuccess(response, data)),
  community: (request, response) => analyticsService.community(request.query, request.user).then((data) => sendSuccess(response, data)),
  learning: (request, response) => analyticsService.learning(request.query, request.user).then((data) => sendSuccess(response, data)),
  challenges: (request, response) => analyticsService.challenges(request.query, request.user).then((data) => sendSuccess(response, data)),
  events: (request, response) => analyticsService.events(request.query, request.user).then((data) => sendSuccess(response, data)),
  organizations: (request, response) => analyticsService.organizations(request.query, request.user).then((data) => sendSuccess(response, data)),
  engagement: (request, response) => analyticsService.engagement(request.query, request.user).then((data) => sendSuccess(response, data)),
  subscriptions: (request, response) => analyticsService.subscriptions(request.query, request.user).then((data) => sendSuccess(response, data)),
  organizationScope: (request, response) => analyticsService.organizationScope(request.validated.params.id, request.user).then((data) => sendSuccess(response, data)),
};
