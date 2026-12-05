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
const MATERIAL_TYPES = ['agenda', 'handout', 'presentation', 'recording', 'other'];
const ATTENDANCE_STATUSES = ['attended', 'absent', 'excused'];

function canManageEvents(user) {
  return (user?.permissions || []).includes(PERMISSIONS.EVENTS_MANAGE);
}

async function isOrganizationMember(userId, organizationId) {
  if (!organizationId) return false;
  const member = await models.OrganizationMembers.findOne({
    where: { organization_id: organizationId, user_id: userId, membership_status: 'active' },
  });
  return Boolean(member);
}

async function assertEventAccess(event, user) {
  if (canManageEvents(user)) return;
  if (event.created_by === user.id) return;
  if (event.organization_id && await isOrganizationMember(user.id, event.organization_id)) return;
  throw new AuthorizationError('You do not manage this event');
}

async function serializeEvent(event, lang = 'en', viewer) {
  const plain = event.get ? event.get({ plain: true }) : event;
  const [translation, location, registrationCount, myRegistration] = await Promise.all([
    pickTranslation(models.EventTranslations, 'event_id', plain.id, lang),
    models.EventLocations.findOne({ where: { event_id: plain.id } }),
    models.EventRegistrations.count({ where: { event_id: plain.id, registration_status: { [Op.in]: ['registered', 'waitlisted'] } } }),
    viewer?.id ? models.EventRegistrations.findOne({ where: { event_id: plain.id, user_id: viewer.id } }) : null,
  ]);
  const { created_by: _createdBy, organization_id: _orgId, ...rest } = plain;
  return {
    ...rest,
    startsAt: plain.starts_at,
    endsAt: plain.ends_at,
    createdAt: plain.created_at,
    translation,
    location: location ? location.get({ plain: true }) : null,
    registeredCount: registrationCount,
    myRegistration: myRegistration ? myRegistration.get({ plain: true }) : null,
  };
}

async function saveLocation(eventId, location, transaction) {
  if (!location) return;
  await models.EventLocations.upsert({
    event_id: eventId,
    venue_name: location.venueName || null,
    address: location.address || null,
    region: location.region || null,
    city: location.city || null,
    meeting_url: location.meetingUrl || null,
    access_information: location.accessInformation || null,
  }, { transaction });
}

export const eventService = {
  async listEvents(query = {}, viewer) {
    const lang = assertLanguageCode(query.lang);
    const { limit, offset, page } = pagination(query);
    const where = {};
    const privileged = canManageEvents(viewer);
    if (query.status) where.event_status = query.status;
    else if (!privileged) where.event_status = 'published';
    if (query.type) where.event_type = query.type;
    if (query.format) where.event_format = query.format;
    if (query.organizationId) where.organization_id = query.organizationId;
    if (query.upcoming === 'true') where.starts_at = { [Op.gte]: now() };
    if (query.from || query.to) {
      where.starts_at = {
        ...(query.from ? { [Op.gte]: new Date(query.from) } : {}),
        ...(query.to ? { [Op.lte]: new Date(query.to) } : {}),
      };
    }
    if (query.search) {
      const matches = await models.EventTranslations.findAll({
        where: { title: { [Op.iLike]: `%${query.search}%` } },
        attributes: ['event_id'],
      });
      where.id = { [Op.in]: matches.length ? matches.map((row) => row.event_id) : [0] };
    }
    if (query.region || query.city) {
      const locationWhere = {};
      if (query.region) locationWhere.region = { [Op.iLike]: `%${query.region}%` };
      if (query.city) locationWhere.city = { [Op.iLike]: `%${query.city}%` };
      const locations = await models.EventLocations.findAll({ where: locationWhere, attributes: ['event_id'] });
      where.id = { [Op.in]: locations.length ? locations.map((row) => row.event_id) : [0] };
    }
    const result = await models.Events.findAndCountAll({
      where,
      order: [['starts_at', 'ASC']],
      limit,
      offset,
    });
    const data = await Promise.all(result.rows.map((event) => serializeEvent(event, lang, viewer)));
    return { data, meta: { page, limit, total: result.count } };
  },

  async getEvent(id, lang = 'en', viewer) {
    const event = await models.Events.findByPk(id);
    if (!event) throw new NotFoundError('Event not found');
    const privileged = canManageEvents(viewer) || event.created_by === viewer?.id
      || (event.organization_id && viewer?.id && await isOrganizationMember(viewer.id, event.organization_id));
    if (event.event_status !== 'published' && !privileged) throw new NotFoundError('Event not found');
    const data = await serializeEvent(event, lang, viewer);
    const [facilitators, materials] = await Promise.all([
      models.EventFacilitators.findAll({ where: { event_id: id } }),
      models.EventMaterials.findAll({ where: { event_id: id } }),
    ]);
    data.facilitators = facilitators.map((row) => row.get({ plain: true }));
    data.materials = materials.map((row) => row.get({ plain: true }));
    return data;
  },

  async createEvent(user, input) {
    if (input.organizationId) {
      const organization = await models.Organizations.findByPk(input.organizationId);
      if (!organization) throw new NotFoundError('Organization not found');
      if (!canManageEvents(user) && !await isOrganizationMember(user.id, input.organizationId)) {
        throw new AuthorizationError('You must be a member of the organization to create its events');
      }
    } else if (!canManageEvents(user)) {
      throw new AuthorizationError('Event creation requires events.manage permission or organization membership');
    }
    this._assertSchedule(input.startsAt, input.endsAt);
    const transaction = await sequelize.transaction();
    try {
      const event = await models.Events.create({
        organization_id: input.organizationId || null,
        created_by: user.id,
        event_type: input.type,
        event_format: input.format,
        starts_at: new Date(input.startsAt),
        ends_at: new Date(input.endsAt),
        capacity: input.capacity ?? null,
        event_status: input.status || 'draft',
        created_at: now(),
      }, { transaction });
      await saveTranslationRows(models.EventTranslations, 'event_id', event.id, input.translations, [
        'title', 'description',
      ], transaction);
      await saveLocation(event.id, input.location, transaction);
      await transaction.commit();
      return this.getEvent(event.id, 'en', user);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  _assertSchedule(startsAt, endsAt) {
    const start = new Date(startsAt);
    const end = new Date(endsAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      throw new ValidationError([{ path: 'startsAt', message: 'Invalid event dates' }]);
    }
    if (end <= start) {
      throw new ValidationError([{ path: 'endsAt', message: 'End time must be after start time' }]);
    }
  },

  async updateEvent(id, user, input) {
    const event = await models.Events.findByPk(id);
    if (!event) throw new NotFoundError('Event not found');
    await assertEventAccess(event, user);
    if (input.startsAt || input.endsAt) {
      this._assertSchedule(input.startsAt || event.starts_at, input.endsAt || event.ends_at);
    }
    const transaction = await sequelize.transaction();
    try {
      await event.update({
        ...(input.organizationId !== undefined ? { organization_id: input.organizationId } : {}),
        ...(input.type !== undefined ? { event_type: input.type } : {}),
        ...(input.format !== undefined ? { event_format: input.format } : {}),
        ...(input.startsAt !== undefined ? { starts_at: new Date(input.startsAt) } : {}),
        ...(input.endsAt !== undefined ? { ends_at: new Date(input.endsAt) } : {}),
        ...(input.capacity !== undefined ? { capacity: input.capacity } : {}),
        ...(input.status !== undefined ? { event_status: input.status } : {}),
      }, { transaction });
      await saveTranslationRows(models.EventTranslations, 'event_id', id, input.translations, [
        'title', 'description',
      ], transaction);
      if (input.location) await saveLocation(id, input.location, transaction);
      await transaction.commit();
      return this.getEvent(id, 'en', user);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async deleteEvent(id, user, request) {
    const event = await models.Events.findByPk(id);
    if (!event) throw new NotFoundError('Event not found');
    await assertEventAccess(event, user);
    const registrations = await models.EventRegistrations.count({ where: { event_id: id } });
    if (registrations) {
      await event.update({ event_status: 'cancelled' });
      await recordAudit({ actorId: user.id, action: 'event.cancel', entityType: 'event', entityId: id, request });
      return { cancelled: true };
    }
    await sequelize.transaction(async (transaction) => {
      await models.EventTranslations.destroy({ where: { event_id: id }, transaction });
      await models.EventLocations.destroy({ where: { event_id: id }, transaction });
      await models.EventFacilitators.destroy({ where: { event_id: id }, transaction });
      await models.EventMaterials.destroy({ where: { event_id: id }, transaction });
      await event.destroy({ transaction });
    });
    return { removed: true };
  },

  // ---------------- Registration ----------------
  async register(user, eventId) {
    const event = await models.Events.findByPk(eventId);
    if (!event || event.event_status !== 'published') throw new NotFoundError('Published event not found');
    if (event.ends_at && new Date(event.ends_at) < now()) throw new ConflictError('Event has already ended');
    return sequelize.transaction(async (transaction) => {
      let registration = await models.EventRegistrations.findOne({
        where: { event_id: eventId, user_id: user.id },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (registration && registration.registration_status === 'registered') {
        throw new ConflictError('Already registered for this event');
      }
      let status = 'registered';
      if (event.capacity !== null) {
        const active = await models.EventRegistrations.count({
          where: { event_id: eventId, registration_status: 'registered' },
          transaction,
        });
        if (active >= event.capacity) status = 'waitlisted';
      }
      if (registration) {
        await registration.update({ registration_status: status, registered_at: now() }, { transaction });
      } else {
        registration = await models.EventRegistrations.create({
          event_id: eventId,
          user_id: user.id,
          registration_status: status,
          registered_at: now(),
        }, { transaction });
      }
      await notificationService.notify(user.id, {
        type: 'event_registration',
        title: status === 'waitlisted' ? 'Waitlisted for event' : 'Event registration confirmed',
        body: `Your registration for event ${eventId} is ${status}.`,
        linkTo: `/events/${eventId}`,
      });
      return registration.get({ plain: true });
    });
  },

  async cancelRegistration(user, eventId) {
    const registration = await models.EventRegistrations.findOne({
      where: { event_id: eventId, user_id: user.id },
    });
    if (!registration || registration.registration_status === 'cancelled') {
      throw new NotFoundError('Registration not found');
    }
    await registration.update({ registration_status: 'cancelled' });
    await notificationService.notify(user.id, {
      type: 'event_registration',
      title: 'Event registration cancelled',
      body: `Your registration for event ${eventId} was cancelled.`,
      linkTo: `/events/${eventId}`,
    });
    return { cancelled: true };
  },

  async myRegistrations(user, query = {}) {
    const { limit, offset, page } = pagination(query);
    const where = { user_id: user.id };
    if (query.status) where.registration_status = query.status;
    const result = await models.EventRegistrations.findAndCountAll({
      where,
      order: [['registered_at', 'DESC']],
      limit,
      offset,
    });
    const data = await Promise.all(result.rows.map(async (registration) => {
      const plain = registration.get({ plain: true });
      const event = await models.Events.findByPk(plain.event_id);
      return {
        ...plain,
        event: event ? await serializeEvent(event, 'en', user) : null,
      };
    }));
    return { data, meta: { page, limit, total: result.count } };
  },

  async listParticipants(eventId, user, query = {}) {
    const event = await models.Events.findByPk(eventId);
    if (!event) throw new NotFoundError('Event not found');
    await assertEventAccess(event, user);
    const { limit, offset, page } = pagination(query);
    const where = { event_id: eventId };
    if (query.status) where.registration_status = query.status;
    const result = await models.EventRegistrations.findAndCountAll({
      where,
      order: [['registered_at', 'ASC']],
      limit,
      offset,
    });
    const userIds = result.rows.map((row) => row.user_id);
    const aliases = userIds.length
      ? await models.CommunityAliases.findAll({ where: { user_id: { [Op.in]: userIds } } })
      : [];
    const aliasByUser = new Map(aliases.map((alias) => [alias.user_id, alias.alias]));
    const data = result.rows.map((registration) => ({
      ...registration.get({ plain: true }),
      displayAlias: aliasByUser.get(registration.user_id) || `Participant-${registration.user_id}`,
    }));
    return { data, meta: { page, limit, total: result.count } };
  },

  // ---------------- Attendance & feedback ----------------
  async recordAttendance(user, eventId, input) {
    const event = await models.Events.findByPk(eventId);
    if (!event) throw new NotFoundError('Event not found');
    await assertEventAccess(event, user);
    if (!ATTENDANCE_STATUSES.includes(input.status)) {
      throw new ValidationError([{ path: 'status', message: `Must be one of: ${ATTENDANCE_STATUSES.join(', ')}` }]);
    }
    const registration = await models.EventRegistrations.findOne({
      where: { event_id: eventId, user_id: input.userId },
    });
    if (!registration) throw new NotFoundError('Registration not found');
    const [attendance] = await models.EventAttendance.findOrCreate({
      where: { registration_id: registration.id },
      defaults: {
        registration_id: registration.id,
        attendance_status: input.status,
        checked_in_at: input.status === 'attended' ? now() : null,
        recorded_by: user.id,
      },
    });
    await attendance.update({
      attendance_status: input.status,
      checked_in_at: input.status === 'attended' ? (attendance.checked_in_at || now()) : null,
      recorded_by: user.id,
    });
    return attendance.get({ plain: true });
  },

  async submitFeedback(user, eventId, input) {
    if (input.rating !== undefined && input.rating !== null
      && (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5)) {
      throw new ValidationError([{ path: 'rating', message: 'Rating must be an integer between 1 and 5' }]);
    }
    const registration = await models.EventRegistrations.findOne({
      where: { event_id: eventId, user_id: user.id, registration_status: 'registered' },
    });
    if (!registration) throw new NotFoundError('Registration not found');
    const [feedback] = await models.EventFeedback.findOrCreate({
      where: { registration_id: registration.id },
      defaults: {
        registration_id: registration.id,
        rating: input.rating ?? null,
        feedback_text: input.feedbackText || null,
        submitted_at: now(),
      },
    });
    await feedback.update({
      rating: input.rating ?? feedback.rating,
      feedback_text: input.feedbackText ?? feedback.feedback_text,
      submitted_at: now(),
    });
    return feedback.get({ plain: true });
  },

  // ---------------- Facilitators & materials ----------------
  async listFacilitators(eventId) {
    const event = await models.Events.findByPk(eventId);
    if (!event) throw new NotFoundError('Event not found');
    const facilitators = await models.EventFacilitators.findAll({ where: { event_id: eventId } });
    const userIds = facilitators.map((row) => row.user_id);
    const users = userIds.length
      ? await models.Users.findAll({ where: { id: { [Op.in]: userIds } }, attributes: ['id', 'display_name'] })
      : [];
    const userById = new Map(users.map((row) => [row.id, row.display_name]));
    return facilitators.map((row) => ({
      ...row.get({ plain: true }),
      displayName: userById.get(row.user_id) || null,
    }));
  },

  async addFacilitator(user, eventId, input) {
    const event = await models.Events.findByPk(eventId);
    if (!event) throw new NotFoundError('Event not found');
    await assertEventAccess(event, user);
    const target = await models.Users.findByPk(input.userId);
    if (!target) throw new NotFoundError('User not found');
    const [facilitator] = await models.EventFacilitators.findOrCreate({
      where: { event_id: eventId, user_id: input.userId },
      defaults: {
        event_id: eventId,
        user_id: input.userId,
        facilitator_role: input.role || 'facilitator',
        assigned_by: user.id,
        assigned_at: now(),
      },
    });
    return facilitator.get({ plain: true });
  },

  async removeFacilitator(user, eventId, userId) {
    const event = await models.Events.findByPk(eventId);
    if (!event) throw new NotFoundError('Event not found');
    await assertEventAccess(event, user);
    const removed = await models.EventFacilitators.destroy({
      where: { event_id: eventId, user_id: userId },
    });
    if (!removed) throw new NotFoundError('Facilitator assignment not found');
    return { removed: true };
  },

  async listMaterials(eventId) {
    const event = await models.Events.findByPk(eventId);
    if (!event) throw new NotFoundError('Event not found');
    const materials = await models.EventMaterials.findAll({ where: { event_id: eventId } });
    const fileIds = materials.map((row) => row.file_id);
    const files = fileIds.length
      ? await models.UploadedFiles.findAll({ where: { id: { [Op.in]: fileIds } }, attributes: ['id', 'original_filename', 'mime_type'] })
      : [];
    const fileById = new Map(files.map((file) => [file.id, file]));
    return materials.map((row) => ({
      ...row.get({ plain: true }),
      file: fileById.get(row.file_id) || null,
    }));
  },

  async addMaterial(user, eventId, input) {
    const event = await models.Events.findByPk(eventId);
    if (!event) throw new NotFoundError('Event not found');
    await assertEventAccess(event, user);
    if (!MATERIAL_TYPES.includes(input.materialType)) {
      throw new ValidationError([{ path: 'materialType', message: `Must be one of: ${MATERIAL_TYPES.join(', ')}` }]);
    }
    const file = await models.UploadedFiles.findByPk(input.fileId);
    if (!file) throw new NotFoundError('File not found');
    return models.EventMaterials.create({
      event_id: eventId,
      file_id: input.fileId,
      material_type: input.materialType,
      uploaded_by: user.id,
      uploaded_at: now(),
    });
  },

  async removeMaterial(user, materialId) {
    const material = await models.EventMaterials.findByPk(materialId);
    if (!material) throw new NotFoundError('Material not found');
    const event = await models.Events.findByPk(material.event_id);
    await assertEventAccess(event, user);
    await material.destroy();
    return { removed: true };
  },
};
