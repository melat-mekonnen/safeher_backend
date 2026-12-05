import { challengeService } from './challenge.service.js';
import { sendSuccess } from '../../shared/utils/http-response.js';

const langOf = (request) => request.query?.lang || request.validated?.query?.lang || 'en';

export const challengeController = {
  listCategories: (request, response) => challengeService.listCategories(langOf(request)).then((data) => sendSuccess(response, data)),
  createCategory: (request, response) => challengeService.createCategory(request.validated.body).then((data) => sendSuccess(response, data, {}, 201)),
  updateCategory: (request, response) => challengeService.updateCategory(request.validated.params.id, request.validated.body).then((data) => sendSuccess(response, data)),

  listTemplates: (request, response) => challengeService.listTemplates({ ...request.query, viewer: request.user }).then((result) => sendSuccess(response, result.data, result.meta)),
  getTemplate: (request, response) => challengeService.getTemplate(request.validated.params.id, langOf(request), request.user).then((data) => sendSuccess(response, data)),
  createTemplate: (request, response) => challengeService.createTemplate(request.validated.body, request.user.id).then((data) => sendSuccess(response, data, {}, 201)),
  updateTemplate: (request, response) => challengeService.updateTemplate(request.validated.params.id, request.validated.body).then((data) => sendSuccess(response, data)),
  deleteTemplate: (request, response) => challengeService.deleteTemplate(request.validated.params.id).then((data) => sendSuccess(response, data)),

  listTasks: (request, response) => challengeService.listTasks(request.validated.params.id, langOf(request)).then((data) => sendSuccess(response, data)),
  createTask: (request, response) => challengeService.createTask(request.validated.params.id, request.validated.body).then((data) => sendSuccess(response, data, {}, 201)),
  updateTask: (request, response) => challengeService.updateTask(request.validated.params.id, request.validated.body).then((data) => sendSuccess(response, data)),
  deleteTask: (request, response) => challengeService.deleteTask(request.validated.params.id).then((data) => sendSuccess(response, data)),

  listCriteria: (request, response) => challengeService.listCriteria(request.validated.params.id).then((data) => sendSuccess(response, data)),
  createCriterion: (request, response) => challengeService.createCriterion(request.validated.params.id, request.validated.body).then((data) => sendSuccess(response, data, {}, 201)),

  listMyRooms: (request, response) => challengeService.listMyRooms(request.user.id, request.query).then((result) => sendSuccess(response, result.data, result.meta)),
  getRoom: (request, response) => challengeService.getRoom(request.validated.params.id, request.user, langOf(request)).then((data) => sendSuccess(response, data)),
  joinRoom: (request, response) => challengeService.joinRoom(request.user, request.validated.body).then((data) => sendSuccess(response, data, {}, 201)),
  joinByCode: (request, response) => challengeService.joinByCode(request.user, request.validated.body.roomCode).then((data) => sendSuccess(response, data, {}, 201)),
  leaveRoom: (request, response) => challengeService.leaveRoom(request.user, request.validated.params.id).then((data) => sendSuccess(response, data)),
  startRoom: (request, response) => challengeService.startRoom(request.user, request.validated.params.id, request).then((data) => sendSuccess(response, data)),
  completeRoom: (request, response) => challengeService.completeRoom(request.user, request.validated.params.id, request).then((data) => sendSuccess(response, data)),

  listMessages: (request, response) => challengeService.listMessages(request.validated.params.id, request.user).then((data) => sendSuccess(response, data)),
  postMessage: (request, response) => challengeService.postMessage(request.user, request.validated.params.id, request.validated.body.content).then((data) => sendSuccess(response, data, {}, 201)),

  listContributions: (request, response) => challengeService.listContributions(request.validated.params.id, request.user).then((data) => sendSuccess(response, data)),
  addContribution: (request, response) => challengeService.addContribution(request.user, request.validated.params.id, request.validated.body).then((data) => sendSuccess(response, data, {}, 201)),
  listSubmissions: (request, response) => challengeService.listSubmissions(request.validated.params.id, request.user).then((data) => sendSuccess(response, data)),
  submitTask: (request, response) => challengeService.submitTask(request.user, request.validated.params.id, request.validated.body).then((data) => sendSuccess(response, data, {}, 201)),
  scoreSubmission: (request, response) => challengeService.scoreSubmission(request.user, request.validated.params.id, request.validated.body, request).then((data) => sendSuccess(response, data)),

  templateLeaderboard: (request, response) => challengeService.templateLeaderboard(request.validated.params.id).then((data) => sendSuccess(response, data)),
  userLeaderboard: (request, response) => challengeService.userLeaderboard(request.validated.params.id).then((data) => sendSuccess(response, data)),

  matchStatus: (request, response) => challengeService.matchStatus(request.user.id).then((data) => sendSuccess(response, data)),
  cancelMatch: (request, response) => challengeService.cancelMatch(request.user.id).then((data) => sendSuccess(response, data)),

  listAchievements: (request, response) => challengeService.listAchievements(langOf(request)).then((data) => sendSuccess(response, data)),
  myAchievements: (request, response) => challengeService.myAchievements(request.user.id, langOf(request)).then((data) => sendSuccess(response, data)),
};
