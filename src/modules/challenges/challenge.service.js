import { Op } from 'sequelize';
import { randomBytes } from 'node:crypto';
import { models } from '../../database/model-registry.js';
import { sequelize } from '../../database/sequelize.js';
import { ConflictError, NotFoundError, ValidationError, AuthorizationError } from '../../shared/errors/app-errors.js';
import { pagination } from '../../shared/utils/http-response.js';
import { pickTranslation, saveTranslationRows, getLanguageId, assertLanguageCode } from '../../shared/utils/translations.js';
import { PERMISSIONS } from '../../shared/constants/permissions.js';
import { recordAudit } from '../../shared/utils/audit.js';
import { notificationService } from '../notifications/notification.service.js';

const now = () => new Date();
const MATCH_TTL_MINUTES = 15;
const TASK_TYPES = ['discuss', 'choose_answer', 'write_message', 'solve_puzzle', 'plan_action'];
const RESPONSE_TYPES = ['text', 'option', 'file', 'mixed'];

function canManage(user) {
  return (user?.permissions || []).includes(PERMISSIONS.CHALLENGES_MANAGE);
}

async function serializeTemplate(template, lang = 'en', { includeTasks = false } = {}) {
  const plain = template.get ? template.get({ plain: true }) : template;
  const [category, translation] = await Promise.all([
    models.ChallengeCategories.findByPk(plain.category_id),
    pickTranslation(models.ChallengeTemplateTranslations, 'template_id', plain.id, lang),
  ]);
  const categoryTranslation = category
    ? await pickTranslation(models.ChallengeCategoryTranslations, 'category_id', category.id, lang)
    : null;
  const result = {
    id: plain.id,
    categoryId: plain.category_id,
    category: category ? { id: category.id, code: category.code, translation: categoryTranslation } : null,
    difficulty: plain.difficulty,
    minTeamSize: plain.min_team_size,
    maxTeamSize: plain.max_team_size,
    estimatedMinutes: plain.estimated_minutes,
    templateStatus: plain.template_status,
    createdAt: plain.created_at,
    translation,
  };
  if (includeTasks) {
    const tasks = await models.ChallengeTasks.findAll({
      where: { template_id: plain.id },
      order: [['sequence_no', 'ASC']],
    });
    result.tasks = await Promise.all(tasks.map(async (task) => ({
      id: task.id,
      sequenceNo: task.sequence_no,
      taskType: task.task_type,
      responseType: task.response_type,
      maxPoints: Number(task.max_points),
      translation: await pickTranslation(models.ChallengeTaskTranslations, 'task_id', task.id, lang),
    })));
    result.criteria = (await models.ScoringCriteria.findAll({
      where: { template_id: plain.id },
      order: [['sequence_no', 'ASC']],
    })).map((criterion) => criterion.get({ plain: true }));
  }
  return result;
}

async function roomMemberCount(roomId, transaction) {
  return models.ChallengeRoomMembers.count({
    where: { room_id: roomId, member_status: 'active' },
    transaction,
  });
}

async function assertRoomMember(roomId, userId, { moderator = false } = {}) {
  const member = await models.ChallengeRoomMembers.findOne({
    where: { room_id: roomId, user_id: userId, member_status: 'active' },
  });
  if (!member && !moderator) throw new NotFoundError('Challenge room not found');
  return member;
}

async function serializeRoom(room, viewerId, lang = 'en') {
  const plain = room.get ? room.get({ plain: true }) : room;
  const [template, members, memberCount] = await Promise.all([
    models.ChallengeTemplates.findByPk(plain.template_id),
    models.ChallengeRoomMembers.findAll({
      where: { room_id: plain.id, member_status: 'active' },
      attributes: ['user_id', 'member_status', 'joined_at'],
    }),
    roomMemberCount(plain.id),
  ]);
  // Resolve privacy-safe display aliases for members.
  const userIds = members.map((member) => member.user_id);
  const aliases = userIds.length
    ? await models.CommunityAliases.findAll({ where: { user_id: { [Op.in]: userIds } } })
    : [];
  const aliasByUser = new Map(aliases.map((alias) => [alias.user_id, alias.alias]));
  const templateData = template ? await serializeTemplate(template, lang) : null;
  return {
    id: plain.id,
    roomCode: plain.room_code,
    template: templateData,
    matchingMode: plain.matching_mode,
    roomStatus: plain.room_status,
    maxMembers: plain.max_members,
    memberCount,
    members: members.map((member) => ({
      displayAlias: aliasByUser.get(member.user_id) || `Participant-${member.user_id}`,
      isSelf: member.user_id === viewerId,
      joinedAt: member.joined_at,
    })),
    createdAt: plain.created_at,
    startedAt: plain.started_at,
    completedAt: plain.completed_at,
  };
}

// ---------------------------------------------------------------------------
// Matching engine
// ---------------------------------------------------------------------------

async function expireStaleRequests(transaction) {
  await models.ChallengeMatchRequests.update(
    { request_status: 'expired' },
    { where: { request_status: 'waiting', expires_at: { [Op.lt]: now() } }, transaction },
  );
}

async function tryMatch(userId, template, languageId, transaction) {
  await expireStaleRequests(transaction);
  const candidates = await models.ChallengeMatchRequests.findAll({
    where: {
      request_status: 'waiting',
      user_id: { [Op.ne]: userId },
      language_id: languageId,
      expires_at: { [Op.gt]: now() },
    },
    order: [['requested_at', 'ASC']],
    limit: template.max_team_size - 1,
    lock: transaction.LOCK.UPDATE,
    transaction,
  });
  const group = [userId, ...candidates.map((request) => request.user_id)].slice(0, template.max_team_size);
  if (group.length < 2) return null;

  const roomCode = `CH-${randomBytes(4).toString('hex').toUpperCase()}`;
  const room = await models.ChallengeRooms.create({
    template_id: template.id,
    created_by: userId,
    room_code: roomCode,
    matching_mode: 'random',
    room_status: 'active',
    max_members: template.max_team_size,
    created_at: now(),
    started_at: now(),
  }, { transaction });

  const memberIds = [];
  for (const memberId of group) {
    await models.ChallengeRoomMembers.create({
      room_id: room.id,
      user_id: memberId,
      member_status: 'active',
      joined_at: now(),
    }, { transaction });
    memberIds.push(memberId);
  }
  await models.ChallengeMatchRequests.update(
    { request_status: 'matched', matched_room_id: room.id },
    { where: { user_id: { [Op.in]: memberIds }, request_status: 'waiting' }, transaction },
  );
  return { room, memberIds };
}

export const challengeService = {
  // ---------------- Categories ----------------
  async listCategories(lang = 'en') {
    const categories = await models.ChallengeCategories.findAll({ order: [['code', 'ASC']] });
    return Promise.all(categories.map(async (category) => ({
      id: category.id,
      code: category.code,
      translation: await pickTranslation(models.ChallengeCategoryTranslations, 'category_id', category.id, lang),
    })));
  },

  async createCategory(input) {
    const transaction = await sequelize.transaction();
    try {
      const category = await models.ChallengeCategories.create({ code: input.code }, { transaction });
      await saveTranslationRows(models.ChallengeCategoryTranslations, 'category_id', category.id, input.translations, [
        'name', 'description',
      ], transaction);
      await transaction.commit();
      return category;
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async updateCategory(id, input) {
    const category = await models.ChallengeCategories.findByPk(id);
    if (!category) throw new NotFoundError('Challenge category not found');
    const transaction = await sequelize.transaction();
    try {
      if (input.code) await category.update({ code: input.code }, { transaction });
      await saveTranslationRows(models.ChallengeCategoryTranslations, 'category_id', id, input.translations, [
        'name', 'description',
      ], transaction);
      await transaction.commit();
      return category;
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  // ---------------- Templates (challenges) ----------------
  async listTemplates(query = {}) {
    const lang = assertLanguageCode(query.lang);
    const { limit, offset, page } = pagination(query);
    const where = {};
    if (query.status) where.template_status = query.status;
    else if (!query.includeDrafts && !canManage(query.viewer)) where.template_status = 'published';
    if (query.categoryId) where.category_id = query.categoryId;
    if (query.difficulty) where.difficulty = query.difficulty;
    if (query.search) {
      const matches = await models.ChallengeTemplateTranslations.findAll({
        where: { title: { [Op.iLike]: `%${query.search}%` } },
        attributes: ['template_id'],
      });
      where.id = { [Op.in]: matches.length ? matches.map((row) => row.template_id) : [0] };
    }
    const result = await models.ChallengeTemplates.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      limit,
      offset,
    });
    const data = await Promise.all(result.rows.map((template) => serializeTemplate(template, lang)));
    return { data, meta: { page, limit, total: result.count } };
  },

  async getTemplate(id, lang = 'en', viewer) {
    const template = await models.ChallengeTemplates.findByPk(id);
    if (!template || (template.template_status !== 'published' && !canManage(viewer))) {
      throw new NotFoundError('Challenge not found');
    }
    return serializeTemplate(template, lang, { includeTasks: true });
  },

  async createTemplate(input, actorId) {
    const category = await models.ChallengeCategories.findByPk(input.categoryId);
    if (!category) throw new NotFoundError('Challenge category not found');
    const transaction = await sequelize.transaction();
    try {
      const template = await models.ChallengeTemplates.create({
        category_id: input.categoryId,
        difficulty: input.difficulty || 'beginner',
        min_team_size: input.minTeamSize ?? 2,
        max_team_size: input.maxTeamSize ?? 5,
        estimated_minutes: input.estimatedMinutes ?? null,
        template_status: input.status || 'draft',
        created_by: actorId,
        created_at: now(),
      }, { transaction });
      await saveTranslationRows(models.ChallengeTemplateTranslations, 'template_id', template.id, input.translations, [
        'title', 'summary', 'instructions',
      ], transaction);
      await saveCriteria(template.id, input.criteria, transaction);
      await transaction.commit();
      return this.getTemplate(template.id, 'en');
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async updateTemplate(id, input) {
    const template = await models.ChallengeTemplates.findByPk(id);
    if (!template) throw new NotFoundError('Challenge not found');
    const transaction = await sequelize.transaction();
    try {
      await template.update({
        ...(input.categoryId !== undefined ? { category_id: input.categoryId } : {}),
        ...(input.difficulty !== undefined ? { difficulty: input.difficulty } : {}),
        ...(input.minTeamSize !== undefined ? { min_team_size: input.minTeamSize } : {}),
        ...(input.maxTeamSize !== undefined ? { max_team_size: input.maxTeamSize } : {}),
        ...(input.estimatedMinutes !== undefined ? { estimated_minutes: input.estimatedMinutes } : {}),
        ...(input.status !== undefined ? { template_status: input.status } : {}),
      }, { transaction });
      await saveTranslationRows(models.ChallengeTemplateTranslations, 'template_id', id, input.translations, [
        'title', 'summary', 'instructions',
      ], transaction);
      if (input.criteria) await saveCriteria(id, input.criteria, transaction);
      await transaction.commit();
      return this.getTemplate(id, 'en');
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async deleteTemplate(id) {
    const template = await models.ChallengeTemplates.findByPk(id);
    if (!template) throw new NotFoundError('Challenge not found');
    const rooms = await models.ChallengeRooms.count({ where: { template_id: id } });
    if (rooms) {
      await template.update({ template_status: 'archived' });
      return { archived: true };
    }
    await sequelize.transaction(async (transaction) => {
      const tasks = await models.ChallengeTasks.findAll({ where: { template_id: id }, transaction });
      for (const task of tasks) {
        await models.ChallengeTaskTranslations.destroy({ where: { task_id: task.id }, transaction });
      }
      await models.ChallengeTasks.destroy({ where: { template_id: id }, transaction });
      await models.ChallengeTemplateTranslations.destroy({ where: { template_id: id }, transaction });
      await models.ScoringCriteria.destroy({ where: { template_id: id }, transaction });
      await template.destroy({ transaction });
    });
    return { removed: true };
  },

  // ---------------- Tasks ----------------
  async listTasks(templateId, lang = 'en') {
    const template = await models.ChallengeTemplates.findByPk(templateId);
    if (!template) throw new NotFoundError('Challenge not found');
    const tasks = await models.ChallengeTasks.findAll({
      where: { template_id: templateId },
      order: [['sequence_no', 'ASC']],
    });
    return Promise.all(tasks.map(async (task) => ({
      id: task.id,
      sequenceNo: task.sequence_no,
      taskType: task.task_type,
      responseType: task.response_type,
      maxPoints: Number(task.max_points),
      translation: await pickTranslation(models.ChallengeTaskTranslations, 'task_id', task.id, lang),
    })));
  },

  async createTask(templateId, input) {
    const template = await models.ChallengeTemplates.findByPk(templateId);
    if (!template) throw new NotFoundError('Challenge not found');
    if (!TASK_TYPES.includes(input.taskType)) throw new ValidationError([{ path: 'taskType', message: `Must be one of: ${TASK_TYPES.join(', ')}` }]);
    if (!RESPONSE_TYPES.includes(input.responseType)) throw new ValidationError([{ path: 'responseType', message: `Must be one of: ${RESPONSE_TYPES.join(', ')}` }]);
    const transaction = await sequelize.transaction();
    try {
      const task = await models.ChallengeTasks.create({
        template_id: templateId,
        sequence_no: input.sequenceNo,
        task_type: input.taskType,
        response_type: input.responseType,
        max_points: input.maxPoints ?? 0,
      }, { transaction });
      await saveTranslationRows(models.ChallengeTaskTranslations, 'task_id', task.id, input.translations, [
        'prompt', 'guidance',
      ], transaction);
      await transaction.commit();
      return task;
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async updateTask(id, input) {
    const task = await models.ChallengeTasks.findByPk(id);
    if (!task) throw new NotFoundError('Challenge task not found');
    const transaction = await sequelize.transaction();
    try {
      await task.update({
        ...(input.sequenceNo !== undefined ? { sequence_no: input.sequenceNo } : {}),
        ...(input.taskType !== undefined ? { task_type: input.taskType } : {}),
        ...(input.responseType !== undefined ? { response_type: input.responseType } : {}),
        ...(input.maxPoints !== undefined ? { max_points: input.maxPoints } : {}),
      }, { transaction });
      await saveTranslationRows(models.ChallengeTaskTranslations, 'task_id', id, input.translations, [
        'prompt', 'guidance',
      ], transaction);
      await transaction.commit();
      return task;
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async deleteTask(id) {
    const task = await models.ChallengeTasks.findByPk(id);
    if (!task) throw new NotFoundError('Challenge task not found');
    const submissions = await models.ChallengeSubmissions.count({ where: { task_id: id } });
    if (submissions) throw new ConflictError('Task has submissions and cannot be deleted');
    await sequelize.transaction(async (transaction) => {
      await models.ChallengeTaskTranslations.destroy({ where: { task_id: id }, transaction });
      await task.destroy({ transaction });
    });
    return { removed: true };
  },

  // ---------------- Scoring criteria ----------------
  async listCriteria(templateId) {
    const template = await models.ChallengeTemplates.findByPk(templateId);
    if (!template) throw new NotFoundError('Challenge not found');
    return models.ScoringCriteria.findAll({ where: { template_id: templateId }, order: [['sequence_no', 'ASC']] });
  },

  async createCriterion(templateId, input) {
    const template = await models.ChallengeTemplates.findByPk(templateId);
    if (!template) throw new NotFoundError('Challenge not found');
    return models.ScoringCriteria.create({
      template_id: templateId,
      code: input.code,
      description: input.description || null,
      max_score: input.maxScore,
      sequence_no: input.sequenceNo ?? 0,
    });
  },

  // ---------------- Rooms / teams ----------------
  async listMyRooms(userId, query = {}) {
    const { limit, offset, page } = pagination(query);
    const memberships = await models.ChallengeRoomMembers.findAll({
      where: { user_id: userId, member_status: 'active' },
      attributes: ['room_id'],
    });
    const roomIds = memberships.map((membership) => membership.room_id);
    if (!roomIds.length) return { data: [], meta: { page, limit, total: 0 } };
    const where = { id: { [Op.in]: roomIds } };
    if (query.status) where.room_status = query.status;
    const result = await models.ChallengeRooms.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      limit,
      offset,
    });
    const lang = assertLanguageCode(query.lang);
    const data = await Promise.all(result.rows.map((room) => serializeRoom(room, userId, lang)));
    return { data, meta: { page, limit, total: result.count } };
  },

  async getRoom(id, user, lang = 'en') {
    const room = await models.ChallengeRooms.findByPk(id);
    if (!room) throw new NotFoundError('Challenge room not found');
    await assertRoomMember(id, user.id, { moderator: canManage(user) });
    const data = await serializeRoom(room, user.id, lang);
    data.messages = await this.listMessages(id, user);
    return data;
  },

  async joinRoom(user, input) {
    const template = await models.ChallengeTemplates.findByPk(input.templateId);
    if (!template || template.template_status !== 'published') throw new NotFoundError('Published challenge not found');
    const transaction = await sequelize.transaction();
    try {
      // Prevent duplicate active participation.
      const existing = await models.ChallengeRoomMembers.findOne({
        where: { user_id: user.id, member_status: 'active' },
        include: [{ model: models.ChallengeRooms, as: 'room', where: { room_status: { [Op.in]: ['waiting', 'active'] } }, required: true }],
        transaction,
      });
      if (existing) throw new ConflictError('You are already participating in an active challenge room');

      const mode = input.matchingMode || 'open';
      if (mode === 'random') {
        const language = await getLanguageId(input.languageCode || 'en', transaction);
        // Enter the matching queue: create or reuse a waiting request.
        let request = await models.ChallengeMatchRequests.findOne({
          where: { user_id: user.id, request_status: 'waiting' },
          transaction,
        });
        if (!request) {
          request = await models.ChallengeMatchRequests.create({
            user_id: user.id,
            language_id: language,
            request_status: 'waiting',
            requested_at: now(),
            expires_at: new Date(now().getTime() + MATCH_TTL_MINUTES * 60000),
          }, { transaction });
        }
        const match = await tryMatch(user.id, template, language, transaction);
        await transaction.commit();
        if (match) {
          const room = await serializeRoom(match.room, user.id);
          for (const memberId of match.memberIds) {
            if (memberId !== user.id) {
              await notificationService.notify(memberId, {
                type: 'challenge_match',
                title: 'Challenge match found',
                body: `You have been matched into challenge room ${room.roomCode}.`,
                linkTo: `/challenges/rooms/${room.id}`,
              });
            }
          }
          return { matched: true, room };
        }
        return { matched: false, queued: true, expiresAt: request.expires_at };
      }

      // open / invite modes join or create a room directly.
      let room;
      if (mode === 'open') {
        room = await models.ChallengeRooms.findOne({
          where: {
            template_id: template.id,
            matching_mode: 'open',
            room_status: { [Op.in]: ['waiting', 'active'] },
          },
          order: [['created_at', 'ASC']],
          transaction,
          lock: transaction.LOCK.UPDATE,
        });
        if (room) {
          const count = await roomMemberCount(room.id, transaction);
          if (count >= room.max_members) room = null;
        }
      }
      if (!room) {
        room = await models.ChallengeRooms.create({
          template_id: template.id,
          created_by: user.id,
          room_code: `CH-${randomBytes(4).toString('hex').toUpperCase()}`,
          matching_mode: mode === 'invite' ? 'invite' : 'open',
          room_status: 'active',
          max_members: template.max_team_size,
          created_at: now(),
          started_at: now(),
        }, { transaction });
      }
      await models.ChallengeRoomMembers.create({
        room_id: room.id,
        user_id: user.id,
        member_status: 'active',
        joined_at: now(),
      }, { transaction });
      await transaction.commit();
      return { matched: true, room: await serializeRoom(room, user.id) };
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async joinByCode(user, roomCode) {
    const room = await models.ChallengeRooms.findOne({ where: { room_code: roomCode } });
    if (!room || room.matching_mode !== 'invite') throw new NotFoundError('Invite room not found');
    if (!['waiting', 'active'].includes(room.room_status)) throw new ConflictError('Room is not joinable');
    const count = await roomMemberCount(room.id);
    if (count >= room.max_members) throw new ConflictError('Room is full');
    const existing = await models.ChallengeRoomMembers.findOne({
      where: { room_id: room.id, user_id: user.id },
    });
    if (existing) {
      if (existing.member_status === 'active') throw new ConflictError('Already a room member');
      await existing.update({ member_status: 'active', left_at: null, joined_at: now() });
    } else {
      await models.ChallengeRoomMembers.create({
        room_id: room.id,
        user_id: user.id,
        member_status: 'active',
        joined_at: now(),
      });
    }
    return serializeRoom(room, user.id);
  },

  async leaveRoom(user, roomId) {
    const member = await models.ChallengeRoomMembers.findOne({
      where: { room_id: roomId, user_id: user.id, member_status: 'active' },
    });
    if (!member) throw new NotFoundError('Room membership not found');
    await member.update({ member_status: 'left', left_at: now() });
    const remaining = await roomMemberCount(roomId);
    if (remaining === 0) {
      await models.ChallengeRooms.update({ room_status: 'cancelled' }, { where: { id: roomId, room_status: { [Op.in]: ['waiting', 'active'] } } });
    }
    return { left: true };
  },

  async startRoom(user, roomId, request) {
    const room = await models.ChallengeRooms.findByPk(roomId);
    if (!room) throw new NotFoundError('Challenge room not found');
    if (room.created_by !== user.id && !canManage(user)) throw new AuthorizationError('Only the room creator can start the challenge');
    if (room.room_status !== 'waiting') throw new ConflictError('Room is not waiting');
    await room.update({ room_status: 'active', started_at: now() });
    await recordAudit({ actorId: user.id, action: 'challenge.room.start', entityType: 'challenge_room', entityId: roomId, request });
    return serializeRoom(room, user.id);
  },

  async completeRoom(user, roomId, request) {
    const room = await models.ChallengeRooms.findByPk(roomId);
    if (!room) throw new NotFoundError('Challenge room not found');
    await assertRoomMember(roomId, user.id, { moderator: canManage(user) });
    if (!['active', 'submitted'].includes(room.room_status)) throw new ConflictError('Room cannot be completed from its current state');
    await sequelize.transaction(async (transaction) => {
      await room.update({ room_status: 'completed', completed_at: now() }, { transaction });
      const members = await models.ChallengeRoomMembers.findAll({
        where: { room_id: roomId, member_status: 'active' },
        transaction,
      });
      for (const member of members) {
        await notificationService.notify(member.user_id, {
          type: 'challenge_completed',
          title: 'Challenge completed',
          body: `Challenge room ${room.room_code} has been completed.`,
          linkTo: `/challenges/rooms/${room.id}`,
        });
      }
    });
    await recordAudit({ actorId: user.id, action: 'challenge.room.complete', entityType: 'challenge_room', entityId: roomId, request });
    return serializeRoom(room, user.id);
  },

  // ---------------- Room messages ----------------
  async listMessages(roomId, user) {
    await assertRoomMember(roomId, user.id, { moderator: canManage(user) });
    const messages = await models.ChallengeRoomMessages.findAll({
      where: { room_id: roomId, message_status: 'visible' },
      order: [['sent_at', 'ASC']],
      limit: 200,
    });
    return messages.map((message) => message.get({ plain: true }));
  },

  async postMessage(user, roomId, content) {
    const room = await models.ChallengeRooms.findByPk(roomId);
    if (!room) throw new NotFoundError('Challenge room not found');
    await assertRoomMember(roomId, user.id);
    if (['completed', 'cancelled', 'expired'].includes(room.room_status)) {
      throw new ConflictError('Room is closed for new messages');
    }
    return models.ChallengeRoomMessages.create({
      room_id: roomId,
      sender_user_id: user.id,
      content,
      message_status: 'visible',
      sent_at: now(),
    });
  },

  // ---------------- Contributions & submissions ----------------
  async addContribution(user, roomId, input) {
    const room = await models.ChallengeRooms.findByPk(roomId);
    if (!room) throw new NotFoundError('Challenge room not found');
    await assertRoomMember(roomId, user.id);
    if (['completed', 'cancelled', 'expired'].includes(room.room_status)) {
      throw new ConflictError('Room is closed for contributions');
    }
    const task = await models.ChallengeTasks.findOne({ where: { id: input.taskId, template_id: room.template_id } });
    if (!task) throw new ValidationError([{ path: 'taskId', message: 'Task does not belong to this challenge' }]);
    return models.ChallengeContributions.create({
      room_id: roomId,
      task_id: task.id,
      user_id: user.id,
      contribution_text: input.contributionText || null,
      file_id: input.fileId || null,
      created_at: now(),
    });
  },

  async listContributions(roomId, user) {
    await assertRoomMember(roomId, user.id, { moderator: canManage(user) });
    const contributions = await models.ChallengeContributions.findAll({
      where: { room_id: roomId },
      order: [['created_at', 'ASC']],
    });
    const userIds = [...new Set(contributions.map((c) => c.user_id))];
    const aliases = userIds.length
      ? await models.CommunityAliases.findAll({ where: { user_id: { [Op.in]: userIds } } })
      : [];
    const aliasByUser = new Map(aliases.map((alias) => [alias.user_id, alias.alias]));
    return contributions.map((contribution) => ({
      ...contribution.get({ plain: true }),
      authorAlias: aliasByUser.get(contribution.user_id) || `Participant-${contribution.user_id}`,
    }));
  },

  async submitTask(user, roomId, input) {
    const room = await models.ChallengeRooms.findByPk(roomId);
    if (!room) throw new NotFoundError('Challenge room not found');
    await assertRoomMember(roomId, user.id);
    if (['completed', 'cancelled', 'expired'].includes(room.room_status)) {
      throw new ConflictError('Room is closed for submissions');
    }
    const task = await models.ChallengeTasks.findOne({ where: { id: input.taskId, template_id: room.template_id } });
    if (!task) throw new ValidationError([{ path: 'taskId', message: 'Task does not belong to this challenge' }]);
    if (task.response_type !== 'file' && !input.responseText?.trim()) {
      throw new ValidationError([{ path: 'responseText', message: 'A response is required for this task' }]);
    }
    // Contributors must be active room members.
    const contributorIds = [...new Set([user.id, ...(input.contributorIds || [])])];
    const members = await models.ChallengeRoomMembers.findAll({
      where: { room_id: roomId, user_id: { [Op.in]: contributorIds }, member_status: 'active' },
      attributes: ['user_id'],
    });
    if (members.length !== contributorIds.length) {
      throw new ValidationError([{ path: 'contributorIds', message: 'All contributors must be active room members' }]);
    }
    return sequelize.transaction(async (transaction) => {
      let submission = await models.ChallengeSubmissions.findOne({
        where: { room_id: roomId, task_id: task.id },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (submission && submission.submission_status === 'reviewed') {
        throw new ConflictError('Submission has already been reviewed');
      }
      if (submission) {
        await submission.update({
          response_text: input.responseText || null,
          file_id: input.fileId || null,
          submitted_by: user.id,
          submission_status: 'submitted',
          submitted_at: now(),
        }, { transaction });
        await models.SubmissionContributors.destroy({ where: { submission_id: submission.id }, transaction });
      } else {
        submission = await models.ChallengeSubmissions.create({
          room_id: roomId,
          task_id: task.id,
          submitted_by: user.id,
          response_text: input.responseText || null,
          file_id: input.fileId || null,
          submission_status: 'submitted',
          submitted_at: now(),
        }, { transaction });
      }
      await models.SubmissionContributors.bulkCreate(
        contributorIds.map((contributorId) => ({ submission_id: submission.id, user_id: contributorId })),
        { transaction },
      );
      await models.ChallengeRooms.update(
        { room_status: 'submitted' },
        { where: { id: roomId, room_status: 'active' } },
      );
      return { id: submission.id, submissionStatus: submission.submission_status, submittedAt: submission.submitted_at };
    });
  },

  async listSubmissions(roomId, user) {
    await assertRoomMember(roomId, user.id, { moderator: canManage(user) });
    const submissions = await models.ChallengeSubmissions.findAll({
      where: { room_id: roomId },
      order: [['submitted_at', 'ASC']],
    });
    const data = await Promise.all(submissions.map(async (submission) => {
      const plain = submission.get({ plain: true });
      const [scores, contributors] = await Promise.all([
        models.SubmissionScores.findAll({ where: { submission_id: submission.id } }),
        models.SubmissionContributors.findAll({ where: { submission_id: submission.id }, attributes: ['user_id'] }),
      ]);
      const userIds = contributors.map((contributor) => contributor.user_id);
      const aliases = userIds.length
        ? await models.CommunityAliases.findAll({ where: { user_id: { [Op.in]: userIds } } })
        : [];
      const aliasByUser = new Map(aliases.map((alias) => [alias.user_id, alias.alias]));
      return {
        ...plain,
        contributors: userIds.map((contributorId) => ({
          displayAlias: aliasByUser.get(contributorId) || `Participant-${contributorId}`,
        })),
        scores: scores.map((score) => score.get({ plain: true })),
        totalScore: scores.reduce((sum, score) => sum + Number(score.score), 0),
      };
    }));
    return data;
  },

  async scoreSubmission(user, submissionId, input, request) {
    const submission = await models.ChallengeSubmissions.findByPk(submissionId);
    if (!submission) throw new NotFoundError('Submission not found');
    const room = await models.ChallengeRooms.findByPk(submission.room_id);
    const isModerator = canManage(user);
    const isRoomCreator = room?.created_by === user.id;
    if (!isModerator && !isRoomCreator) throw new AuthorizationError('Only moderators or the room creator can score submissions');
    const criteria = await models.ScoringCriteria.findAll({
      where: { template_id: room.template_id },
      attributes: ['id', 'max_score'],
    });
    const criteriaById = new Map(criteria.map((criterion) => [criterion.id, criterion]));
    for (const scoreInput of input.scores) {
      const criterion = criteriaById.get(scoreInput.criterionId);
      if (!criterion) throw new ValidationError([{ path: 'scores.criterionId', message: 'Criterion does not belong to this challenge' }]);
      if (Number(scoreInput.score) < 0 || Number(scoreInput.score) > Number(criterion.max_score)) {
        throw new ValidationError([{ path: 'scores.score', message: `Score must be between 0 and ${criterion.max_score}` }]);
      }
    }
    await sequelize.transaction(async (transaction) => {
      for (const scoreInput of input.scores) {
        await models.SubmissionScores.upsert({
          submission_id: submission.id,
          criterion_id: scoreInput.criterionId,
          score: scoreInput.score,
          reviewed_by: user.id,
          reviewed_at: now(),
        }, { transaction });
      }
      await submission.update({ submission_status: 'reviewed' }, { transaction });
    });
    await recordAudit({
      actorId: user.id,
      action: 'challenge.submission.score',
      entityType: 'challenge_submission',
      entityId: submission.id,
      summary: `Scored ${input.scores.length} criteria`,
      request,
    });
    return { id: submission.id, submissionStatus: 'reviewed' };
  },

  // ---------------- Leaderboards ----------------
  async templateLeaderboard(templateId, _lang = 'en') {
    const template = await models.ChallengeTemplates.findByPk(templateId);
    if (!template) throw new NotFoundError('Challenge not found');
    const rows = await sequelize.query(`
      SELECT r.id AS room_id, r.room_code, r.room_status,
             COALESCE(SUM(ss.score), 0) AS total_score,
             (SELECT COUNT(*) FROM challenge_room_members crm
               WHERE crm.room_id = r.id AND crm.member_status = 'active') AS member_count
      FROM challenge_rooms r
      LEFT JOIN challenge_submissions cs ON cs.room_id = r.id
      LEFT JOIN submission_scores ss ON ss.submission_id = cs.id
      WHERE r.template_id = :templateId AND r.room_status IN ('submitted', 'completed')
      GROUP BY r.id, r.room_code, r.room_status
      ORDER BY total_score DESC, r.completed_at ASC NULLS LAST
      LIMIT 50
    `, { replacements: { templateId }, type: sequelize.QueryTypes.SELECT });
    return rows.map((row) => ({
      roomId: row.room_id,
      roomCode: row.room_code,
      roomStatus: row.room_status,
      memberCount: Number(row.member_count),
      totalScore: Number(row.total_score),
    }));
  },

  async userLeaderboard(templateId) {
    const template = await models.ChallengeTemplates.findByPk(templateId);
    if (!template) throw new NotFoundError('Challenge not found');
    const rows = await sequelize.query(`
      SELECT sc.user_id, COALESCE(SUM(ss.score), 0) AS total_score,
             COUNT(DISTINCT cs.id) AS submissions_reviewed
      FROM challenge_rooms r
      JOIN challenge_submissions cs ON cs.room_id = r.id
      JOIN submission_contributors sc ON sc.submission_id = cs.id
      JOIN submission_scores ss ON ss.submission_id = cs.id
      WHERE r.template_id = :templateId AND r.room_status IN ('submitted', 'completed')
      GROUP BY sc.user_id
      ORDER BY total_score DESC
      LIMIT 50
    `, { replacements: { templateId }, type: sequelize.QueryTypes.SELECT });
    const userIds = rows.map((row) => row.user_id);
    const aliases = userIds.length
      ? await models.CommunityAliases.findAll({ where: { user_id: { [Op.in]: userIds } } })
      : [];
    const aliasByUser = new Map(aliases.map((alias) => [alias.user_id, alias.alias]));
    return rows.map((row, index) => ({
      rank: index + 1,
      displayAlias: aliasByUser.get(row.user_id) || `Participant-${row.user_id}`,
      totalScore: Number(row.total_score),
      submissionsReviewed: Number(row.submissions_reviewed),
    }));
  },

  // ---------------- Matching queue ----------------
  async matchStatus(userId) {
    await expireStaleRequests();
    const request = await models.ChallengeMatchRequests.findOne({
      where: { user_id: userId, request_status: { [Op.in]: ['waiting', 'matched'] } },
      order: [['requested_at', 'DESC']],
    });
    if (!request) return { status: 'none' };
    return {
      status: request.request_status,
      requestedAt: request.requested_at,
      expiresAt: request.expires_at,
      matchedRoomId: request.matched_room_id,
    };
  },

  async cancelMatch(userId) {
    const request = await models.ChallengeMatchRequests.findOne({
      where: { user_id: userId, request_status: 'waiting' },
    });
    if (!request) throw new NotFoundError('No active matching request');
    await request.update({ request_status: 'cancelled' });
    return { cancelled: true };
  },

  // ---------------- Achievements ----------------
  async listAchievements(lang = 'en') {
    const achievements = await models.AchievementDefinitions.findAll({ order: [['code', 'ASC']] });
    return Promise.all(achievements.map(async (achievement) => ({
      id: achievement.id,
      code: achievement.code,
      iconKey: achievement.icon_key,
      translation: await pickTranslation(models.AchievementTranslations, 'achievement_id', achievement.id, lang),
    })));
  },

  async myAchievements(userId, lang = 'en') {
    const awards = await models.UserAchievementAwards.findAll({
      where: { user_id: userId },
      order: [['awarded_at', 'DESC']],
    });
    return Promise.all(awards.map(async (award) => {
      const definition = await models.AchievementDefinitions.findByPk(award.achievement_id);
      return {
        id: award.id,
        awardedAt: award.awarded_at,
        sourceRoomId: award.source_room_id,
        achievement: definition ? {
          id: definition.id,
          code: definition.code,
          iconKey: definition.icon_key,
          translation: await pickTranslation(models.AchievementTranslations, 'achievement_id', definition.id, lang),
        } : null,
      };
    }));
  },
};

async function saveCriteria(templateId, criteria, transaction) {
  for (const criterion of criteria || []) {
    await models.ScoringCriteria.upsert({
      template_id: templateId,
      code: criterion.code,
      description: criterion.description || null,
      max_score: criterion.maxScore,
      sequence_no: criterion.sequenceNo ?? 0,
    }, { transaction });
  }
}
