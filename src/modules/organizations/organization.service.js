import { Op } from 'sequelize';
import { models } from '../../database/model-registry.js';
import { sequelize } from '../../database/sequelize.js';
import { ConflictError, NotFoundError, ValidationError, AuthorizationError } from '../../shared/errors/app-errors.js';
import { pagination } from '../../shared/utils/http-response.js';
import { pickTranslation, saveTranslationRows, assertLanguageCode } from '../../shared/utils/translations.js';
import { PERMISSIONS } from '../../shared/constants/permissions.js';
import { recordAudit } from '../../shared/utils/audit.js';
import { notificationService } from '../notifications/notification.service.js';

const now = () => new Date();
const ORG_STATUSES = ['pending', 'active', 'suspended', 'closed'];
const ORG_ADMIN_ROLE_CODES = ['owner', 'organization_admin'];
const MEMBERSHIP_STATUSES = ['active', 'invited', 'suspended', 'removed'];
const PROGRAM_STATUSES = ['draft', 'active', 'completed', 'cancelled', 'archived'];

const PARTNERSHIP_STATUSES = ['active', 'paused', 'expired', 'terminated'];

function canManageOrganizations(user) {
  return (user?.permissions || []).includes(PERMISSIONS.ORGANIZATIONS_MANAGE);
}

async function orgRoleByCode(code, transaction) {
  const role = await models.OrganizationRoles.findOne({ where: { code }, transaction });
  if (!role) throw new NotFoundError(`Organization role '${code}' is not configured`);
  return role;
}

async function isOrgAdmin(userId, organizationId) {
  const member = await models.OrganizationMembers.findOne({
    where: { organization_id: organizationId, user_id: userId, membership_status: 'active' },
    include: [{
      model: models.OrganizationRoles,
      as: 'organizationRole',
      required: true,
      where: { code: { [Op.in]: ORG_ADMIN_ROLE_CODES } },
    }],
  });
  return Boolean(member);
}

async function assertOrgAccess(organizationId, user, { adminOnly = false } = {}) {
  if (canManageOrganizations(user)) return;
  const member = await models.OrganizationMembers.findOne({
    where: { organization_id: organizationId, user_id: user.id, membership_status: 'active' },
  });
  if (!member) throw new AuthorizationError('You are not a member of this organization');
  if (adminOnly) {
    const role = await models.OrganizationRoles.findByPk(member.organization_role_id);
    if (!role || !ORG_ADMIN_ROLE_CODES.includes(role.code)) {
      throw new AuthorizationError('Organization administrator role required');
    }
  }
  return member;
}

async function serializeOrganization(organization, _lang = 'en', viewer) {
  const plain = organization.get ? organization.get({ plain: true }) : organization;
  const [type, memberCount] = await Promise.all([
    models.OrganizationTypes.findByPk(plain.organization_type_id),
    models.OrganizationMembers.count({ where: { organization_id: plain.id, membership_status: 'active' } }),
  ]);
  const myMembership = viewer?.id
    ? await models.OrganizationMembers.findOne({
        where: { organization_id: plain.id, user_id: viewer.id },
        include: [{ model: models.OrganizationRoles, as: 'organizationRole', attributes: ['id', 'code', 'name'] }],
      })
    : null;
  return {
    id: plain.id,
    organizationTypeId: plain.organization_type_id,
    organizationType: type ? { id: type.id, code: type.code, name: type.name } : null,
    legalName: plain.legal_name,
    displayName: plain.display_name,
    description: plain.description,
    email: plain.email,
    phone: plain.phone,
    websiteUrl: plain.website_url,
    status: plain.status,
    createdAt: plain.created_at,
    updatedAt: plain.updated_at,
    memberCount,
    myMembership: myMembership ? {
      id: myMembership.id,
      status: myMembership.membership_status,
      role: myMembership.organizationRole,
    } : null,
  };
}

async function serializeMember(member, _lang = 'en') {
  const plain = member.get ? member.get({ plain: true }) : member;
  const [user, role] = await Promise.all([
    models.Users.findByPk(plain.user_id, { attributes: ['id', 'display_name'] }),
    models.OrganizationRoles.findByPk(plain.organization_role_id),
  ]);
  return {
    id: plain.id,
    userId: plain.user_id,
    displayName: user?.display_name || null,
    organizationRoleId: plain.organization_role_id,
    role: role ? { id: role.id, code: role.code, name: role.name } : null,
    membershipStatus: plain.membership_status,
    joinedAt: plain.joined_at,
    invitedBy: plain.invited_by,
  };
}

async function serializeProgram(program, lang = 'en') {
  const plain = program.get ? program.get({ plain: true }) : program;
  const translation = await pickTranslation(models.OrganizationProgramTranslations, 'program_id', plain.id, lang);
  return {
    id: plain.id,
    organizationId: plain.organization_id,
    programCode: plain.program_code,
    programStatus: plain.program_status,
    startsOn: plain.starts_on,
    endsOn: plain.ends_on,
    createdAt: plain.created_at,
    updatedAt: plain.updated_at,
    translation,
  };
}

export const organizationService = {
  // ---------------- Types ----------------
  async listTypes() {
    return models.OrganizationTypes.findAll({ order: [['name', 'ASC']] });
  },

  async createType(input) {
    const existing = await models.OrganizationTypes.findOne({ where: { code: input.code } });
    if (existing) throw new ConflictError('Organization type code already exists');
    return models.OrganizationTypes.create({ code: input.code, name: input.name });
  },

  async updateType(id, input) {
    const type = await models.OrganizationTypes.findByPk(id);
    if (!type) throw new NotFoundError('Organization type not found');
    await type.update({
      ...(input.code !== undefined ? { code: input.code } : {}),
      ...(input.name !== undefined ? { name: input.name } : {}),
    });
    return type;
  },

  // ---------------- Organizations ----------------
  async listOrganizations(query = {}, viewer) {
    const { limit, offset, page } = pagination(query);
    const where = {};
    if (query.status) where.status = query.status;
    else if (!canManageOrganizations(viewer)) where.status = 'active';
    if (query.typeId) where.organization_type_id = query.typeId;
    if (query.search) {
      where[Op.or] = [
        { legal_name: { [Op.iLike]: `%${query.search}%` } },
        { display_name: { [Op.iLike]: `%${query.search}%` } },
      ];
    }
    if (query.mine === 'true' && viewer?.id) {
      const memberships = await models.OrganizationMembers.findAll({
        where: { user_id: viewer.id, membership_status: 'active' },
        attributes: ['organization_id'],
      });
      where.id = { [Op.in]: memberships.map((membership) => membership.organization_id) };
    }
    const result = await models.Organizations.findAndCountAll({
      where,
      order: [['display_name', 'ASC']],
      limit,
      offset,
    });
    const data = await Promise.all(result.rows.map((organization) => serializeOrganization(organization, 'en', viewer)));
    return { data, meta: { page, limit, total: result.count } };
  },

  async getOrganization(id, viewer) {
    const organization = await models.Organizations.findByPk(id);
    if (!organization) throw new NotFoundError('Organization not found');
    const privileged = canManageOrganizations(viewer)
      || organization.status === 'active'
      || (viewer?.id && await isOrgAdmin(viewer.id, id))
      || (viewer?.id && await models.OrganizationMembers.findOne({
        where: { organization_id: id, user_id: viewer.id, membership_status: 'active' },
      }));
    if (!privileged) throw new NotFoundError('Organization not found');
    return serializeOrganization(organization, 'en', viewer);
  },

  async createOrganization(user, input) {
    const type = await models.OrganizationTypes.findByPk(input.organizationTypeId);
    if (!type) throw new NotFoundError('Organization type not found');
    const transaction = await sequelize.transaction();
    try {
      const organization = await models.Organizations.create({
        organization_type_id: input.organizationTypeId,
        legal_name: input.legalName,
        display_name: input.displayName,
        description: input.description || null,
        email: input.email || null,
        phone: input.phone || null,
        website_url: input.websiteUrl || null,
        status: 'pending',
        created_by: user.id,
        created_at: now(),
      }, { transaction });
      // Creator becomes the owner.
      const ownerRole = await orgRoleByCode('owner', transaction);
      await models.OrganizationMembers.create({
        organization_id: organization.id,
        user_id: user.id,
        organization_role_id: ownerRole.id,
        membership_status: 'active',
        joined_at: now(),
        invited_by: user.id,
      }, { transaction });
      await transaction.commit();
      await recordAudit({ actorId: user.id, action: 'organization.register', entityType: 'organization', entityId: organization.id });
      return this.getOrganization(organization.id, user);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async updateOrganization(id, user, input, request) {
    const organization = await models.Organizations.findByPk(id);
    if (!organization) throw new NotFoundError('Organization not found');
    await assertOrgAccess(id, user, { adminOnly: true });
    await organization.update({
      ...(input.organizationTypeId !== undefined ? { organization_type_id: input.organizationTypeId } : {}),
      ...(input.legalName !== undefined ? { legal_name: input.legalName } : {}),
      ...(input.displayName !== undefined ? { display_name: input.displayName } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.websiteUrl !== undefined ? { website_url: input.websiteUrl } : {}),
      updated_at: now(),
    });
    await recordAudit({ actorId: user.id, action: 'organization.update', entityType: 'organization', entityId: id, request });
    return this.getOrganization(id, user);
  },

  async setOrganizationStatus(id, user, status, request) {
    if (!ORG_STATUSES.includes(status)) throw new ValidationError([{ path: 'status', message: 'Invalid organization status' }]);
    const organization = await models.Organizations.findByPk(id);
    if (!organization) throw new NotFoundError('Organization not found');
    await organization.update({ status, updated_at: now() });
    await recordAudit({ actorId: user.id, action: `organization.status.${status}`, entityType: 'organization', entityId: id, request });
    return this.getOrganization(id, user);
  },

  // ---------------- Members ----------------
  async listMembers(organizationId, user, query = {}) {
    await assertOrgAccess(organizationId, user);
    const { limit, offset, page } = pagination(query);
    const where = { organization_id: organizationId };
    if (query.status) where.membership_status = query.status;
    const result = await models.OrganizationMembers.findAndCountAll({
      where,
      order: [['joined_at', 'ASC']],
      limit,
      offset,
    });
    const data = await Promise.all(result.rows.map((member) => serializeMember(member)));
    return { data, meta: { page, limit, total: result.count } };
  },

  async listOrgRoles() {
    return models.OrganizationRoles.findAll({ order: [['name', 'ASC']] });
  },

  async addMember(user, organizationId, input) {
    await assertOrgAccess(organizationId, user, { adminOnly: true });
    const target = await models.Users.findByPk(input.userId);
    if (!target) throw new NotFoundError('User not found');
    const role = await models.OrganizationRoles.findByPk(input.organizationRoleId);
    if (!role) throw new NotFoundError('Organization role not found');
    const [member, created] = await models.OrganizationMembers.findOrCreate({
      where: { organization_id: organizationId, user_id: input.userId },
      defaults: {
        organization_id: organizationId,
        user_id: input.userId,
        organization_role_id: input.organizationRoleId,
        membership_status: 'active',
        joined_at: now(),
        invited_by: user.id,
      },
    });
    if (!created) {
      await member.update({ organization_role_id: input.organizationRoleId, membership_status: 'active' });
    }
    await notificationService.notify(input.userId, {
      type: 'organization',
      title: 'Organization membership',
      body: `You have been added to organization ${organizationId}.`,
      linkTo: `/organizations/${organizationId}`,
    });
    return serializeMember(member);
  },

  async updateMember(user, organizationId, memberId, input) {
    await assertOrgAccess(organizationId, user, { adminOnly: true });
    const member = await models.OrganizationMembers.findOne({
      where: { id: memberId, organization_id: organizationId },
    });
    if (!member) throw new NotFoundError('Member not found');
    if (input.organizationRoleId) {
      const role = await models.OrganizationRoles.findByPk(input.organizationRoleId);
      if (!role) throw new NotFoundError('Organization role not found');
    }
    if (input.membershipStatus && !MEMBERSHIP_STATUSES.includes(input.membershipStatus)) {
      throw new ValidationError([{ path: 'membershipStatus', message: 'Invalid membership status' }]);
    }
    await member.update({
      ...(input.organizationRoleId !== undefined ? { organization_role_id: input.organizationRoleId } : {}),
      ...(input.membershipStatus !== undefined ? { membership_status: input.membershipStatus } : {}),
    });
    return serializeMember(member);
  },

  async removeMember(user, organizationId, memberId, request) {
    await assertOrgAccess(organizationId, user, { adminOnly: true });
    const member = await models.OrganizationMembers.findOne({
      where: { id: memberId, organization_id: organizationId },
    });
    if (!member) throw new NotFoundError('Member not found');
    await member.update({ membership_status: 'removed' });
    await recordAudit({ actorId: user.id, action: 'organization.member.remove', entityType: 'organization_member', entityId: memberId, request });
    return { removed: true };
  },

  // ---------------- Branding ----------------
  async getBranding(organizationId, user) {
    await assertOrgAccess(organizationId, user);
    const branding = await models.OrganizationBranding.findOne({ where: { organization_id: organizationId } });
    return branding ? branding.get({ plain: true }) : null;
  },

  async upsertBranding(user, organizationId, input) {
    await assertOrgAccess(organizationId, user, { adminOnly: true });
    const [branding] = await models.OrganizationBranding.findOrCreate({
      where: { organization_id: organizationId },
      defaults: { organization_id: organizationId, updated_at: now() },
    });
    await branding.update({
      ...(input.logoFileId !== undefined ? { logo_file_id: input.logoFileId } : {}),
      ...(input.primaryColor !== undefined ? { primary_color: input.primaryColor } : {}),
      ...(input.secondaryColor !== undefined ? { secondary_color: input.secondaryColor } : {}),
      ...(input.customDomain !== undefined ? { custom_domain: input.customDomain } : {}),
      updated_by: user.id,
      updated_at: now(),
    });
    return branding.get({ plain: true });
  },

  // ---------------- Programs ----------------
  async listPrograms(organizationId, user, query = {}) {
    await assertOrgAccess(organizationId, user);
    const lang = assertLanguageCode(query.lang);
    const { limit, offset, page } = pagination(query);
    const where = { organization_id: organizationId };
    if (query.status) where.program_status = query.status;
    const result = await models.OrganizationPrograms.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      limit,
      offset,
    });
    const data = await Promise.all(result.rows.map((program) => serializeProgram(program, lang)));
    return { data, meta: { page, limit, total: result.count } };
  },

  async getProgram(programId, user, lang = 'en') {
    const program = await models.OrganizationPrograms.findByPk(programId);
    if (!program) throw new NotFoundError('Program not found');
    await assertOrgAccess(program.organization_id, user);
    const data = await serializeProgram(program, lang);
    const [events, challenges, participants] = await Promise.all([
      models.ProgramEvents.findAll({ where: { program_id: programId } }),
      models.ProgramChallenges.findAll({ where: { program_id: programId } }),
      models.ProgramParticipants.count({ where: { program_id: programId, participation_status: 'active' } }),
    ]);
    data.eventIds = events.map((row) => row.event_id);
    data.challengeTemplateIds = challenges.map((row) => row.challenge_template_id);
    data.activeParticipants = participants;
    return data;
  },

  async createProgram(user, organizationId, input) {
    await assertOrgAccess(organizationId, user, { adminOnly: true });
    const transaction = await sequelize.transaction();
    try {
      const program = await models.OrganizationPrograms.create({
        organization_id: organizationId,
        program_code: input.programCode,
        program_status: input.status || 'draft',
        starts_on: input.startsOn || null,
        ends_on: input.endsOn || null,
        created_by: user.id,
        created_at: now(),
      }, { transaction });
      await saveTranslationRows(models.OrganizationProgramTranslations, 'program_id', program.id, input.translations, [
        'title', 'description',
      ], transaction);
      await linkProgramContent(program.id, input, transaction);
      await transaction.commit();
      return this.getProgram(program.id, user);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async updateProgram(programId, user, input) {
    const program = await models.OrganizationPrograms.findByPk(programId);
    if (!program) throw new NotFoundError('Program not found');
    await assertOrgAccess(program.organization_id, user, { adminOnly: true });
    if (input.status && !PROGRAM_STATUSES.includes(input.status)) {
      throw new ValidationError([{ path: 'status', message: 'Invalid program status' }]);
    }
    const transaction = await sequelize.transaction();
    try {
      await program.update({
        ...(input.programCode !== undefined ? { program_code: input.programCode } : {}),
        ...(input.status !== undefined ? { program_status: input.status } : {}),
        ...(input.startsOn !== undefined ? { starts_on: input.startsOn } : {}),
        ...(input.endsOn !== undefined ? { ends_on: input.endsOn } : {}),
        updated_at: now(),
      }, { transaction });
      await saveTranslationRows(models.OrganizationProgramTranslations, 'program_id', programId, input.translations, [
        'title', 'description',
      ], transaction);
      if (input.eventIds || input.challengeTemplateIds) await linkProgramContent(programId, input, transaction, true);
      await transaction.commit();
      return this.getProgram(programId, user);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async deleteProgram(programId, user) {
    const program = await models.OrganizationPrograms.findByPk(programId);
    if (!program) throw new NotFoundError('Program not found');
    await assertOrgAccess(program.organization_id, user, { adminOnly: true });
    const participants = await models.ProgramParticipants.count({ where: { program_id: programId } });
    if (participants) {
      await program.update({ program_status: 'archived', updated_at: now() });
      return { archived: true };
    }
    await sequelize.transaction(async (transaction) => {
      await models.OrganizationProgramTranslations.destroy({ where: { program_id: programId }, transaction });
      await models.ProgramEvents.destroy({ where: { program_id: programId }, transaction });
      await models.ProgramChallenges.destroy({ where: { program_id: programId }, transaction });
      await program.destroy({ transaction });
    });
    return { removed: true };
  },

  async addParticipant(user, programId, participantUserId) {
    const program = await models.OrganizationPrograms.findByPk(programId);
    if (!program) throw new NotFoundError('Program not found');
    await assertOrgAccess(program.organization_id, user, { adminOnly: true });
    const target = await models.Users.findByPk(participantUserId);
    if (!target) throw new NotFoundError('User not found');
    const [participant, created] = await models.ProgramParticipants.findOrCreate({
      where: { program_id: programId, user_id: participantUserId },
      defaults: {
        program_id: programId,
        user_id: participantUserId,
        participation_status: 'active',
        joined_at: now(),
      },
    });
    if (!created && participant.participation_status === 'withdrawn') {
      await participant.update({ participation_status: 'active', joined_at: now() });
    }
    return participant.get({ plain: true });
  },

  async removeParticipant(user, programId, participantUserId) {
    const program = await models.OrganizationPrograms.findByPk(programId);
    if (!program) throw new NotFoundError('Program not found');
    await assertOrgAccess(program.organization_id, user, { adminOnly: true });
    const participant = await models.ProgramParticipants.findOne({
      where: { program_id: programId, user_id: participantUserId },
    });
    if (!participant) throw new NotFoundError('Participant not found');
    await participant.update({ participation_status: 'withdrawn' });
    return { withdrawn: true };
  },

  async listParticipants(programId, user, query = {}) {
    const program = await models.OrganizationPrograms.findByPk(programId);
    if (!program) throw new NotFoundError('Program not found');
    await assertOrgAccess(program.organization_id, user);
    const { limit, offset, page } = pagination(query);
    const where = { program_id: programId };
    if (query.status) where.participation_status = query.status;
    const result = await models.ProgramParticipants.findAndCountAll({
      where,
      order: [['joined_at', 'DESC']],
      limit,
      offset,
    });
    const userIds = result.rows.map((row) => row.user_id);
    const [users, aliases] = await Promise.all([
      userIds.length ? models.Users.findAll({ where: { id: { [Op.in]: userIds } }, attributes: ['id', 'display_name'] }) : [],
      userIds.length ? models.CommunityAliases.findAll({ where: { user_id: { [Op.in]: userIds } } }) : [],
    ]);
    const userById = new Map(users.map((row) => [row.id, row.display_name]));
    const aliasByUser = new Map(aliases.map((alias) => [alias.user_id, alias.alias]));
    const data = result.rows.map((row) => ({
      ...row.get({ plain: true }),
      displayName: userById.get(row.user_id) || null,
      displayAlias: aliasByUser.get(row.user_id) || null,
    }));
    return { data, meta: { page, limit, total: result.count } };
  },

  // ---------------- Impact reports ----------------
  async createImpactReport(user, organizationId, input) {
    await assertOrgAccess(organizationId, user, { adminOnly: true });
    return models.OrganizationImpactReports.create({
      organization_id: organizationId,
      generated_by: user.id,
      report_file_id: input.reportFileId || null,
      period_start: input.periodStart,
      period_end: input.periodEnd,
      generated_at: now(),
    });
  },

  async listImpactReports(organizationId, user) {
    await assertOrgAccess(organizationId, user);
    return models.OrganizationImpactReports.findAll({
      where: { organization_id: organizationId },
      order: [['generated_at', 'DESC']],
    });
  },

  // ---------------- Partnerships ----------------
  async submitPartnershipApplication(user, organizationId, input) {
    await assertOrgAccess(organizationId, user, { adminOnly: true });
    const existing = await models.PartnershipApplications.findOne({
      where: { organization_id: organizationId, application_status: 'pending' },
    });
    if (existing) throw new ConflictError('A pending partnership application already exists');
    return models.PartnershipApplications.create({
      organization_id: organizationId,
      submitted_by: user.id,
      proposed_purpose: input.proposedPurpose,
      application_status: 'pending',
      submitted_at: now(),
    });
  },

  async listPartnershipApplications(user, query = {}) {
    const { limit, offset, page } = pagination(query);
    const where = {};
    if (query.status) where.application_status = query.status;
    if (query.organizationId) where.organization_id = query.organizationId;
    if (!canManageOrganizations(user) && query.organizationId) {
      await assertOrgAccess(query.organizationId, user);
    } else if (!canManageOrganizations(user)) {
      const memberships = await models.OrganizationMembers.findAll({
        where: { user_id: user.id, membership_status: 'active' },
        attributes: ['organization_id'],
      });
      where.organization_id = { [Op.in]: memberships.map((membership) => membership.organization_id) };
    }
    const result = await models.PartnershipApplications.findAndCountAll({
      where,
      order: [['submitted_at', 'DESC']],
      limit,
      offset,
    });
    const orgIds = [...new Set(result.rows.map((row) => row.organization_id))];
    const orgs = orgIds.length ? await models.Organizations.findAll({ where: { id: { [Op.in]: orgIds } }, attributes: ['id', 'display_name'] }) : [];
    const orgById = new Map(orgs.map((org) => [org.id, org.display_name]));
    const data = result.rows.map((row) => ({
      ...row.get({ plain: true }),
      organizationName: orgById.get(row.organization_id) || null,
    }));
    return { data, meta: { page, limit, total: result.count } };
  },

  async reviewPartnershipApplication(user, applicationId, input, request) {
    if (!['approve', 'reject'].includes(input.decision)) {
      throw new ValidationError([{ path: 'decision', message: 'Must be approve or reject' }]);
    }
    const transaction = await sequelize.transaction();
    try {
      const application = await models.PartnershipApplications.findByPk(applicationId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!application) throw new NotFoundError('Partnership application not found');
      if (application.application_status !== 'pending') throw new ConflictError('Application has already been reviewed');
      const approved = input.decision === 'approve';
      await application.update({
        application_status: approved ? 'approved' : 'rejected',
        reviewed_by: user.id,
        review_note: input.reviewNote || null,
        reviewed_at: now(),
      }, { transaction });
      if (approved) {
        await models.Partnerships.create({
          organization_id: application.organization_id,
          application_id: application.id,
          partnership_status: 'active',
          starts_on: input.startsOn || null,
          ends_on: input.endsOn || null,
          approved_by: user.id,
          created_at: now(),
        }, { transaction });
      }
      await recordAudit({
        actorId: user.id,
        action: `partnership.application.${approved ? 'approve' : 'reject'}`,
        entityType: 'partnership_application',
        entityId: application.id,
        summary: input.reviewNote || null,
        request,
      });
      await transaction.commit();
      return application.get({ plain: true });
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async listPartnerships(organizationId, user) {
    await assertOrgAccess(organizationId, user);
    return models.Partnerships.findAll({
      where: { organization_id: organizationId },
      order: [['created_at', 'DESC']],
    });
  },

  async updatePartnership(user, partnershipId, input, request) {
    const partnership = await models.Partnerships.findByPk(partnershipId);
    if (!partnership) throw new NotFoundError('Partnership not found');
    if (!canManageOrganizations(user)) await assertOrgAccess(partnership.organization_id, user, { adminOnly: true });
    if (input.status && !PARTNERSHIP_STATUSES.includes(input.status)) {
      throw new ValidationError([{ path: 'status', message: 'Invalid partnership status' }]);
    }
    await partnership.update({
      ...(input.status !== undefined ? { partnership_status: input.status } : {}),
      ...(input.startsOn !== undefined ? { starts_on: input.startsOn } : {}),
      ...(input.endsOn !== undefined ? { ends_on: input.endsOn } : {}),
      ...(input.agreementFileId !== undefined ? { agreement_file_id: input.agreementFileId } : {}),
    });
    await recordAudit({ actorId: user.id, action: 'partnership.update', entityType: 'partnership', entityId: partnership.id, request });
    return partnership.get({ plain: true });
  },
};

async function linkProgramContent(programId, input, transaction, replace = false) {
  if (replace) {
    if (input.eventIds) await models.ProgramEvents.destroy({ where: { program_id: programId }, transaction });
    if (input.challengeTemplateIds) await models.ProgramChallenges.destroy({ where: { program_id: programId }, transaction });
  }
  for (const eventId of input.eventIds || []) {
    const event = await models.Events.findByPk(eventId, { transaction });
    if (!event) throw new NotFoundError(`Event ${eventId} not found`);
    await models.ProgramEvents.findOrCreate({
      where: { program_id: programId, event_id: eventId },
      defaults: { program_id: programId, event_id: eventId },
      transaction,
    });
  }
  for (const templateId of input.challengeTemplateIds || []) {
    const template = await models.ChallengeTemplates.findByPk(templateId, { transaction });
    if (!template) throw new NotFoundError(`Challenge template ${templateId} not found`);
    await models.ProgramChallenges.findOrCreate({
      where: { program_id: programId, challenge_template_id: templateId },
      defaults: { program_id: programId, challenge_template_id: templateId },
      transaction,
    });
  }
}
