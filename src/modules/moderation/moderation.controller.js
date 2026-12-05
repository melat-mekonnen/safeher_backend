import { moderationService } from './moderation.service.js';
import { sendSuccess } from '../../shared/utils/http-response.js';

const langOf = (request) => request.query?.lang || request.validated?.query?.lang || 'en';

export const moderationController = {
  listReports: (request, response) => moderationService.listReports(request.validated.query || request.query).then((result) => sendSuccess(response, result.data, result.meta)),
  getReport: (request, response) => moderationService.getReport(request.validated.params.id, langOf(request)).then((data) => sendSuccess(response, data)),
  reviewReport: (request, response) => moderationService.reviewReport(request.validated.params.id, request.user, request.validated.body, request).then((data) => sendSuccess(response, data)),
  listPending: (request, response) => moderationService.listPending(request.validated.query || request.query).then((result) => sendSuccess(response, result.data, result.meta)),
  decidePost: (request, response) => moderationService.decidePost(request.validated.params.id, request.user, request.validated.body, request).then((data) => sendSuccess(response, data)),
  decideComment: (request, response) => moderationService.decideComment(request.validated.params.id, request.user, request.validated.body, request).then((data) => sendSuccess(response, data)),
  contentHistory: (request, response, kind) => moderationService.contentHistory(kind, request.validated.params.id).then((data) => sendSuccess(response, data)),
  listRules: (request, response) => moderationService.listRules(request.validated.query || request.query).then((result) => sendSuccess(response, result.data, result.meta)),
  createRule: (request, response) => moderationService.createRule(request.validated.body, request.user.id).then((data) => sendSuccess(response, data, {}, 201)),
  updateRule: (request, response) => moderationService.updateRule(request.validated.params.id, request.validated.body, request.user.id).then((data) => sendSuccess(response, data)),
  stats: (_request, response) => moderationService.stats().then((data) => sendSuccess(response, data)),
};
