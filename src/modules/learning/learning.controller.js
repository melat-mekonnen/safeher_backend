import { learningService } from './learning.service.js';
import { PERMISSIONS } from '../../shared/constants/permissions.js';
import { sendSuccess } from '../../shared/utils/http-response.js';

const canManage = (request) => request.user?.permissions?.includes(PERMISSIONS.LEARNING_MANAGE) === true
  || request.user?.permissions?.includes(PERMISSIONS.CONTENT_MANAGE) === true;

export const learningController = {
  listModules: async (request, response) => {
    const result = await learningService.listModules({ ...request.query, includeDrafts: canManage(request) });
    return sendSuccess(response, result.data, result.meta);
  },
  getModule: async (request, response) => sendSuccess(response, await learningService.getModule(request.params.id, {
    ...request.query, public: !canManage(request),
  })),
  createModule: async (request, response) => sendSuccess(response, await learningService.createModule(request.body, request.user.id), {}, 201),
  updateModule: async (request, response) => sendSuccess(response, await learningService.updateModule(request.params.id, request.body)),
  deleteModule: async (request, response) => sendSuccess(response, await learningService.archiveModule(request.params.id)),
  listLessons: async (request, response) => {
    const result = await learningService.listLessons({ ...request.query, includeDrafts: canManage(request) });
    return sendSuccess(response, result.data, result.meta);
  },
  getLesson: async (request, response) => sendSuccess(response, await learningService.getLesson(request.params.id, {
    ...request.query, public: !canManage(request),
  })),
  createLesson: async (request, response) => sendSuccess(response, await learningService.createLesson(request.body), {}, 201),
  updateLesson: async (request, response) => sendSuccess(response, await learningService.updateLesson(request.params.id, request.body)),
  deleteLesson: async (request, response) => sendSuccess(response, await learningService.archiveLesson(request.params.id)),
  recordProgress: async (request, response) => sendSuccess(response, await learningService.recordProgress(request.user.id, request.params.id, request.body)),
  progress: async (request, response) => {
    const result = await learningService.progress(request.user.id, request.query);
    return sendSuccess(response, result.data, result.meta);
  },
  progressSummary: async (request, response) => sendSuccess(response, await learningService.progressSummary(request.user.id)),
  moduleProgress: async (request, response) => sendSuccess(response, await learningService.moduleProgress(request.user.id, request.params.id)),
  listQuizzes: async (request, response) => {
    const result = await learningService.listQuizzes({ ...request.query, includeDrafts: canManage(request) });
    return sendSuccess(response, result.data, result.meta);
  },
  getQuiz: async (request, response) => sendSuccess(response, await learningService.getQuiz(request.params.id, {
    public: !canManage(request),
    includeAnswers: canManage(request),
    lang: request.query.lang,
  })),
  createQuiz: async (request, response) => sendSuccess(response, await learningService.createQuiz(request.body), {}, 201),
  updateQuiz: async (request, response) => sendSuccess(response, await learningService.updateQuiz(request.params.id, request.body)),
  deleteQuiz: async (request, response) => sendSuccess(response, await learningService.deleteQuiz(request.params.id)),
  addQuestion: async (request, response) => sendSuccess(response, await learningService.addQuestion(request.params.id, request.body), {}, 201),
  startAttempt: async (request, response) => sendSuccess(response, await learningService.startAttempt(request.user.id, request.params.id, request.query.lang), {}, 201),
  attemptsForQuiz: async (request, response) => {
    const result = await learningService.attemptsForQuiz(request.user.id, request.params.id, request.query);
    return sendSuccess(response, result.data, result.meta);
  },
  getAttempt: async (request, response) => sendSuccess(response, await learningService.getAttempt(request.user.id, request.params.id)),
  recordAnswers: async (request, response) => sendSuccess(response, await learningService.recordAnswers(request.user.id, request.params.id, request.body.answers)),
  submitAttempt: async (request, response) => sendSuccess(response, await learningService.submitAttempt(request.user.id, request.params.id)),
  result: async (request, response) => sendSuccess(response, await learningService.result(request.user.id, request.params.id)),
};
