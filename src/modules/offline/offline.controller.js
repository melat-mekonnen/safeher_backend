import { offlineService } from './offline.service.js';
import { sendSuccess } from '../../shared/utils/http-response.js';

export const offlineController = {
  listPacks: (request, response) => offlineService.listPacks(request.validated.query || request.query, {
    includeUnpublished: Boolean(request.user?.permissions?.includes('offline.manage')),
    userId: request.user?.id || null,
  }).then((result) => sendSuccess(response, result.data, result.meta)),
  getPack: (request, response) => offlineService.getPack(request.validated.params.id, request.user?.id || null).then((data) => sendSuccess(response, data)),

  createPack: (request, response) => offlineService.createPack(request.validated.body, request.user.id).then((data) => sendSuccess(response, data, {}, 201)),
  updatePack: (request, response) => offlineService.updatePack(request.validated.params.id, request.validated.body).then((data) => sendSuccess(response, data)),
  upsertTranslation: (request, response) => offlineService.upsertTranslation(request.validated.params.id, request.validated.body).then((data) => sendSuccess(response, data)),
  setLessons: (request, response) => offlineService.setLessons(request.validated.params.id, request.validated.body.lessonIds || []).then((data) => sendSuccess(response, data)),

  download: (request, response) => offlineService.download(request.user.id, request.validated.params.id).then((data) => sendSuccess(response, data, {}, 201)),
  listDownloads: (request, response) => offlineService.listDownloads(request.user.id).then((data) => sendSuccess(response, data)),
  sync: (request, response) => offlineService.sync(request.user.id, request.validated.params.id, request.validated.body).then((data) => sendSuccess(response, data)),

  listSyncLogs: (request, response) => offlineService.listSyncLogs(request.validated.query || request.query).then((result) => sendSuccess(response, result.data, result.meta)),
};
