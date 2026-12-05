import { serviceDirectoryService } from './service-directory.service.js';
import { sendSuccess } from '../../shared/utils/http-response.js';

const langOf = (request) => request.query?.lang || request.validated?.query?.lang || 'en';

export const serviceDirectoryController = {
  listCategories: (request, response) => serviceDirectoryService.listCategories(langOf(request)).then((data) => sendSuccess(response, data)),
  createCategory: (request, response) => serviceDirectoryService.createCategory(request.validated.body).then((data) => sendSuccess(response, data, {}, 201)),
  updateCategory: (request, response) => serviceDirectoryService.updateCategory(request.validated.params.id, request.validated.body).then((data) => sendSuccess(response, data)),

  listProviders: (request, response) => serviceDirectoryService.listProviders(request.query, request.user).then((result) => sendSuccess(response, result.data, result.meta)),
  getProvider: (request, response) => serviceDirectoryService.getProvider(request.validated.params.id, langOf(request), request.user).then((data) => sendSuccess(response, data)),
  createProvider: (request, response) => serviceDirectoryService.createProvider(request.user, request.validated.body).then((data) => sendSuccess(response, data, {}, 201)),
  updateProvider: (request, response) => serviceDirectoryService.updateProvider(request.validated.params.id, request.user, request.validated.body).then((data) => sendSuccess(response, data)),
  setVerificationStatus: (request, response) => serviceDirectoryService.setVerificationStatus(request.validated.params.id, request.user, request.validated.body, request).then((data) => sendSuccess(response, data)),
  verificationHistory: (request, response) => serviceDirectoryService.verificationHistory(request.validated.params.id).then((data) => sendSuccess(response, data)),
};
