import { eventService } from './event.service.js';
import { sendSuccess } from '../../shared/utils/http-response.js';

const langOf = (request) => request.query?.lang || request.validated?.query?.lang || 'en';

export const eventController = {
  listEvents: (request, response) => eventService.listEvents(request.query, request.user).then((result) => sendSuccess(response, result.data, result.meta)),
  getEvent: (request, response) => eventService.getEvent(request.validated.params.id, langOf(request), request.user).then((data) => sendSuccess(response, data)),
  createEvent: (request, response) => eventService.createEvent(request.user, request.validated.body).then((data) => sendSuccess(response, data, {}, 201)),
  updateEvent: (request, response) => eventService.updateEvent(request.validated.params.id, request.user, request.validated.body).then((data) => sendSuccess(response, data)),
  deleteEvent: (request, response) => eventService.deleteEvent(request.validated.params.id, request.user, request).then((data) => sendSuccess(response, data)),

  register: (request, response) => eventService.register(request.user, request.validated.params.id).then((data) => sendSuccess(response, data, {}, 201)),
  cancelRegistration: (request, response) => eventService.cancelRegistration(request.user, request.validated.params.id).then((data) => sendSuccess(response, data)),
  myRegistrations: (request, response) => eventService.myRegistrations(request.user, request.query).then((result) => sendSuccess(response, result.data, result.meta)),
  listParticipants: (request, response) => eventService.listParticipants(request.validated.params.id, request.user, request.query).then((result) => sendSuccess(response, result.data, result.meta)),

  recordAttendance: (request, response) => eventService.recordAttendance(request.user, request.validated.params.id, request.validated.body).then((data) => sendSuccess(response, data)),
  submitFeedback: (request, response) => eventService.submitFeedback(request.user, request.validated.params.id, request.validated.body).then((data) => sendSuccess(response, data)),

  listFacilitators: (request, response) => eventService.listFacilitators(request.validated.params.id).then((data) => sendSuccess(response, data)),
  addFacilitator: (request, response) => eventService.addFacilitator(request.user, request.validated.params.id, request.validated.body).then((data) => sendSuccess(response, data, {}, 201)),
  removeFacilitator: (request, response) => eventService.removeFacilitator(request.user, request.validated.params.id, request.validated.params.userId).then((data) => sendSuccess(response, data)),

  listMaterials: (request, response) => eventService.listMaterials(request.validated.params.id).then((data) => sendSuccess(response, data)),
  addMaterial: (request, response) => eventService.addMaterial(request.user, request.validated.params.id, request.validated.body).then((data) => sendSuccess(response, data, {}, 201)),
  removeMaterial: (request, response) => eventService.removeMaterial(request.user, request.validated.params.id).then((data) => sendSuccess(response, data)),
};
