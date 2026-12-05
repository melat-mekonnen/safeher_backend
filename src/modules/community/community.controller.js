import { communityService } from './community.service.js';
import { sendSuccess } from '../../shared/utils/http-response.js';

const langOf = (request) => request.query?.lang || request.validated?.query?.lang || 'en';

export const communityController = {
  getAlias: (request, response) => communityService.getOrCreateAlias(request.user.id).then((alias) => sendSuccess(response, alias)),
  updateAlias: (request, response) => communityService.getOrCreateAlias(request.user.id, request.validated.body).then((alias) => sendSuccess(response, alias)),

  listCategories: (request, response) => communityService.listCategories(langOf(request)).then((data) => sendSuccess(response, data)),
  createCategory: (request, response) => communityService.createCategory(request.validated.body, request.user.id).then((data) => sendSuccess(response, data, {}, 201)),
  updateCategory: (request, response) => communityService.updateCategory(request.validated.params.id, request.validated.body).then((data) => sendSuccess(response, data)),
  deleteCategory: (request, response) => communityService.deleteCategory(request.validated.params.id).then((data) => sendSuccess(response, data)),

  listTopics: (request, response) => communityService.listTopics(request.validated.query || request.query).then((result) => sendSuccess(response, result.data, result.meta)),
  createTopic: (request, response) => communityService.createTopic(request.validated.body, request.user.id).then((data) => sendSuccess(response, data, {}, 201)),
  getTopic: (request, response) => communityService.getTopic(request.validated.params.id, { lang: langOf(request), includeUnpublished: true }).then((data) => sendSuccess(response, data)),
  updateTopic: (request, response) => communityService.updateTopic(request.validated.params.id, request.validated.body).then((data) => sendSuccess(response, data)),
  deleteTopic: (request, response) => communityService.deleteTopic(request.validated.params.id).then((data) => sendSuccess(response, data)),

  listPosts: (request, response) => communityService.listPosts(request.validated.query || request.query, request.user).then((result) => sendSuccess(response, result.data, result.meta)),
  createPost: (request, response) => communityService.createPost(request.user, request.validated.body).then((data) => sendSuccess(response, data, {}, 201)),
  getPost: (request, response) => communityService.getPost(request.validated.params.id, request.user, langOf(request)).then((data) => sendSuccess(response, data)),
  updatePost: (request, response) => communityService.updatePost(request.validated.params.id, request.user, request.validated.body).then((data) => sendSuccess(response, data)),
  deletePost: (request, response) => communityService.deletePost(request.validated.params.id, request.user).then((data) => sendSuccess(response, data)),

  listComments: (request, response) => communityService.listComments(request.validated.params.id, request.validated.query || request.query, request.user).then((result) => sendSuccess(response, result.data, result.meta)),
  createComment: (request, response) => communityService.createComment(request.user, request.validated.params.id, request.validated.body).then((data) => sendSuccess(response, data, {}, 201)),
  updateComment: (request, response) => communityService.updateComment(request.validated.params.id, request.user, request.validated.body).then((data) => sendSuccess(response, data)),
  deleteComment: (request, response) => communityService.deleteComment(request.validated.params.id, request.user).then((data) => sendSuccess(response, data)),

  reactToPost: (request, response) => communityService.reactToPost(request.validated.params.id, request.user, request.validated.body.reactionType).then((data) => sendSuccess(response, data)),
  removePostReaction: (request, response) => communityService.removePostReaction(request.validated.params.id, request.user).then((data) => sendSuccess(response, data)),
  reactToComment: (request, response) => communityService.reactToComment(request.validated.params.id, request.user, request.validated.body.reactionType).then((data) => sendSuccess(response, data)),
  removeCommentReaction: (request, response) => communityService.removeCommentReaction(request.validated.params.id, request.user).then((data) => sendSuccess(response, data)),

  listReportReasons: (request, response) => communityService.listReportReasons(langOf(request)).then((data) => sendSuccess(response, data)),
  reportContent: (request, response) => communityService.reportContent(request.user, request.validated.body).then((data) => sendSuccess(response, data, {}, 201)),
  myReports: (request, response) => communityService.myReports(request.user, request.validated.query || request.query).then((result) => sendSuccess(response, result.data, result.meta)),
};
