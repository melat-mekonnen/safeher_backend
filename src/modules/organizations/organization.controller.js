import { organizationService } from './organization.service.js';
import { sendSuccess } from '../../shared/utils/http-response.js';

const langOf = (request) => request.query?.lang || request.validated?.query?.lang || 'en';

export const organizationController = {
  listTypes: (_request, response) => organizationService.listTypes().then((data) => sendSuccess(response, data)),
  createType: (request, response) => organizationService.createType(request.validated.body).then((data) => sendSuccess(response, data, {}, 201)),
  updateType: (request, response) => organizationService.updateType(request.validated.params.id, request.validated.body).then((data) => sendSuccess(response, data)),

  listOrganizations: (request, response) => organizationService.listOrganizations(request.query, request.user).then((result) => sendSuccess(response, result.data, result.meta)),
  getOrganization: (request, response) => organizationService.getOrganization(request.validated.params.id, request.user).then((data) => sendSuccess(response, data)),
  createOrganization: (request, response) => organizationService.createOrganization(request.user, request.validated.body).then((data) => sendSuccess(response, data, {}, 201)),
  updateOrganization: (request, response) => organizationService.updateOrganization(request.validated.params.id, request.user, request.validated.body, request).then((data) => sendSuccess(response, data)),
  setOrganizationStatus: (request, response) => organizationService.setOrganizationStatus(request.validated.params.id, request.user, request.validated.body.status, request).then((data) => sendSuccess(response, data)),

  listMembers: (request, response) => organizationService.listMembers(request.validated.params.id, request.user, request.query).then((result) => sendSuccess(response, result.data, result.meta)),
  listOrgRoles: (_request, response) => organizationService.listOrgRoles().then((data) => sendSuccess(response, data)),
  addMember: (request, response) => organizationService.addMember(request.user, request.validated.params.id, request.validated.body).then((data) => sendSuccess(response, data, {}, 201)),
  updateMember: (request, response) => organizationService.updateMember(request.user, request.validated.params.id, request.validated.params.memberId, request.validated.body).then((data) => sendSuccess(response, data)),
  removeMember: (request, response) => organizationService.removeMember(request.user, request.validated.params.id, request.validated.params.memberId, request).then((data) => sendSuccess(response, data)),

  getBranding: (request, response) => organizationService.getBranding(request.validated.params.id, request.user).then((data) => sendSuccess(response, data)),
  upsertBranding: (request, response) => organizationService.upsertBranding(request.user, request.validated.params.id, request.validated.body).then((data) => sendSuccess(response, data)),

  listPrograms: (request, response) => organizationService.listPrograms(request.validated.params.id, request.user, request.query).then((result) => sendSuccess(response, result.data, result.meta)),
  getProgram: (request, response) => organizationService.getProgram(request.validated.params.id, request.user, langOf(request)).then((data) => sendSuccess(response, data)),
  createProgram: (request, response) => organizationService.createProgram(request.user, request.validated.params.id, request.validated.body).then((data) => sendSuccess(response, data, {}, 201)),
  updateProgram: (request, response) => organizationService.updateProgram(request.validated.params.id, request.user, request.validated.body).then((data) => sendSuccess(response, data)),
  deleteProgram: (request, response) => organizationService.deleteProgram(request.validated.params.id, request.user).then((data) => sendSuccess(response, data)),
  addParticipant: (request, response) => organizationService.addParticipant(request.user, request.validated.params.id, request.validated.body.userId).then((data) => sendSuccess(response, data, {}, 201)),
  removeParticipant: (request, response) => organizationService.removeParticipant(request.user, request.validated.params.id, request.validated.params.userId).then((data) => sendSuccess(response, data)),
  listParticipants: (request, response) => organizationService.listParticipants(request.validated.params.id, request.user, request.query).then((result) => sendSuccess(response, result.data, result.meta)),

  createImpactReport: (request, response) => organizationService.createImpactReport(request.user, request.validated.params.id, request.validated.body).then((data) => sendSuccess(response, data, {}, 201)),
  listImpactReports: (request, response) => organizationService.listImpactReports(request.validated.params.id, request.user).then((data) => sendSuccess(response, data)),

  submitPartnershipApplication: (request, response) => organizationService.submitPartnershipApplication(request.user, request.validated.params.id, request.validated.body).then((data) => sendSuccess(response, data, {}, 201)),
  listPartnershipApplications: (request, response) => organizationService.listPartnershipApplications(request.user, request.query).then((result) => sendSuccess(response, result.data, result.meta)),
  reviewPartnershipApplication: (request, response) => organizationService.reviewPartnershipApplication(request.user, request.validated.params.id, request.validated.body, request).then((data) => sendSuccess(response, data)),
  listPartnerships: (request, response) => organizationService.listPartnerships(request.validated.params.id, request.user).then((data) => sendSuccess(response, data)),
  updatePartnership: (request, response) => organizationService.updatePartnership(request.user, request.validated.params.id, request.validated.body, request).then((data) => sendSuccess(response, data)),
};
