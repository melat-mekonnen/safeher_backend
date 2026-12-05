import { aiService } from './ai.service.js';
import { sendSuccess } from '../../shared/utils/http-response.js';

export const aiController = {
  chat: (request, response) => aiService.chat({
    userId: request.user?.id || null,
    guestSessionId: request.validated.body.guestSessionId || null,
    message: request.validated.body.message,
    conversationId: request.validated.body.conversationId || null,
    languageCode: request.validated.body.languageCode || request.user?.languageCode || null,
  }).then((data) => sendSuccess(response, data)),

  listConversations: (request, response) => aiService.listConversations(request.user.id, request.validated.query || request.query).then((result) => sendSuccess(response, result.data, result.meta)),
  getConversation: (request, response) => aiService.getConversation(request.user.id, request.validated.params.id).then((data) => sendSuccess(response, data)),
  deleteConversation: (request, response) => aiService.deleteConversation(request.user.id, request.validated.params.id).then((data) => sendSuccess(response, data)),

  listKnowledgeSources: (request, response) => aiService.listKnowledgeSources(request.validated.query || request.query).then((result) => sendSuccess(response, result.data, result.meta)),
  getKnowledgeSource: (request, response) => aiService.getKnowledgeSource(request.validated.params.id).then((data) => sendSuccess(response, data)),
  createKnowledgeSource: (request, response) => aiService.createKnowledgeSource(request.validated.body, request.user?.id).then((data) => sendSuccess(response, data, {}, 201)),
  updateKnowledgeSource: (request, response) => aiService.updateKnowledgeSource(request.validated.params.id, request.validated.body, request.user?.id).then((data) => sendSuccess(response, data)),
  addChunk: (request, response) => aiService.addChunk(request.validated.params.id, request.validated.body).then((data) => sendSuccess(response, data, {}, 201)),
  listChunks: (request, response) => aiService.listChunks(request.validated.params.id).then((data) => sendSuccess(response, data)),
};
