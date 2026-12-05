import { scenariosService } from './scenarios.service.js';
import { PERMISSIONS } from '../../shared/constants/permissions.js';
import { sendSuccess } from '../../shared/utils/http-response.js';

const canManage = (request) => request.user?.permissions?.includes(PERMISSIONS.SCENARIOS_MANAGE) === true
  || request.user?.permissions?.includes(PERMISSIONS.CONTENT_MANAGE) === true;

export const scenariosController = {
  list: async (request, response) => {
    const result = await scenariosService.list({ ...request.query, includeDrafts: canManage(request) });
    return sendSuccess(response, result.data, result.meta);
  },
  get: async (request, response) => sendSuccess(response, await scenariosService.get(request.params.id, {
    ...request.query, public: !canManage(request),
  })),
  create: async (request, response) => sendSuccess(response, await scenariosService.create(request.body, request.user.id), {}, 201),
  update: async (request, response) => sendSuccess(response, await scenariosService.update(request.params.id, request.body)),
  archive: async (request, response) => sendSuccess(response, await scenariosService.archive(request.params.id)),
  listSteps: async (request, response) => sendSuccess(response, await scenariosService.listSteps(request.params.id, {
    ...request.query, public: !canManage(request),
  })),
  createStep: async (request, response) => sendSuccess(response, await scenariosService.createStep(request.params.id, {
    ...request.body, lang: request.query.lang,
  }), {}, 201),
  updateStep: async (request, response) => sendSuccess(response, await scenariosService.updateStep(request.params.stepId, {
    ...request.body, lang: request.query.lang,
  })),
  deleteStep: async (request, response) => sendSuccess(response, await scenariosService.deleteStep(request.params.stepId)),
  createChoice: async (request, response) => sendSuccess(response, await scenariosService.createChoice(request.params.stepId, request.body), {}, 201),
  updateChoice: async (request, response) => sendSuccess(response, await scenariosService.updateChoice(request.params.choiceId, request.body)),
  deleteChoice: async (request, response) => sendSuccess(response, await scenariosService.deleteChoice(request.params.choiceId)),
  start: async (request, response) => sendSuccess(response, await scenariosService.startAttempt(
    request.user.id,
    request.params.id,
    request.query.lang || 'en',
  ), {}, 201),
  getAttempt: async (request, response) => sendSuccess(response, await scenariosService.getAttempt(
    request.user.id,
    request.params.id,
    request.query.lang || 'en',
  )),
  respond: async (request, response) => sendSuccess(response, await scenariosService.respond(
    request.user.id,
    request.params.id,
    request.body.choiceId,
    request.query.lang || 'en',
  )),
  complete: async (request, response) => sendSuccess(response, await scenariosService.complete(request.user.id, request.params.id)),
  abandon: async (request, response) => sendSuccess(response, await scenariosService.abandon(request.user.id, request.params.id)),
  history: async (request, response) => {
    const result = await scenariosService.history(request.user.id, request.query);
    return sendSuccess(response, result.data, result.meta);
  },
  progress: async (request, response) => sendSuccess(response, await scenariosService.historySummary(request.user.id)),
};
