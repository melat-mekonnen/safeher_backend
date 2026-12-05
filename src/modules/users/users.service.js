import { Op } from 'sequelize';
import { models } from '../../database/model-registry.js';
import { sequelize } from '../../database/sequelize.js';
import { NotFoundError, ConflictError, ValidationError } from '../../shared/errors/app-errors.js';
import { pagination } from '../../shared/utils/http-response.js';
import { safeUser } from '../auth/auth.service.js';
import { LANGUAGES } from '../../shared/constants/permissions.js';

const userAttributes = ['id', 'display_name', 'email', 'phone', 'avatar_file_id', 'account_status', 'email_verified_at', 'phone_verified_at', 'created_at', 'updated_at'];

export const usersService = {
  async getProfile(userId) {
    const [user, preference] = await Promise.all([
      models.Users.findByPk(userId, { attributes: userAttributes }),
      models.UserPreferences.findOne({
        where: { user_id: userId },
        include: [{ model: models.Languages, as: 'language', attributes: ['id', 'code', 'name'] }],
      }),
    ]);
    if (!user) throw new NotFoundError('User not found');
    return { ...user.get({ plain: true }), preferences: preference?.get({ plain: true }) || null };
  },

  async updateProfile(userId, input) {
    const user = await models.Users.findByPk(userId);
    if (!user) throw new NotFoundError('User not found');
    if (input.email && input.email !== user.email && await models.Users.findOne({ where: { email: input.email } })) {
      throw new ConflictError('Email is already registered');
    }
    if (input.phone && input.phone !== user.phone && await models.Users.findOne({ where: { phone: input.phone } })) {
      throw new ConflictError('Phone is already registered');
    }
    await user.update({
      ...(input.displayName !== undefined ? { display_name: input.displayName } : {}),
      ...(input.email !== undefined ? { email: input.email || null } : {}),
      ...(input.phone !== undefined ? { phone: input.phone || null } : {}),
      ...(input.avatarFileId !== undefined ? { avatar_file_id: input.avatarFileId } : {}),
      updated_at: new Date(),
    });
    return safeUser(user);
  },

  async updatePreferences(userId, input) {
    if (input.languageCode && !LANGUAGES.includes(input.languageCode)) {
      throw new ValidationError([{ path: 'languageCode', message: 'Unsupported language code' }]);
    }
    const values = {};
    if (input.languageCode) {
      const language = await models.Languages.findOne({ where: { code: input.languageCode, is_active: true } });
      if (!language) throw new NotFoundError('Language not found');
      values.language_id = language.id;
    }
    for (const [inputKey, column] of [
      ['fontScale', 'font_scale'],
      ['highContrast', 'high_contrast'],
      ['captionsEnabled', 'captions_enabled'],
      ['audioEnabled', 'audio_enabled'],
      ['reducedMotion', 'reduced_motion'],
      ['notificationsEnabled', 'notifications_enabled'],
    ]) {
      if (input[inputKey] !== undefined) values[column] = input[inputKey];
    }
    values.updated_at = new Date();
    const existing = await models.UserPreferences.findOne({ where: { user_id: userId } });
    if (existing) {
      await existing.update(values);
    } else {
      if (!values.language_id) {
        const fallback = await models.Languages.findOne({ where: { code: 'en', is_active: true } });
        if (!fallback) throw new NotFoundError('Default language is not configured');
        values.language_id = fallback.id;
      }
      await models.UserPreferences.create({ user_id: userId, ...values });
    }
    return this.getProfile(userId);
  },

  async list(input) {
    const { limit, offset, page } = pagination(input);
    const where = {};
    if (input.status) where.account_status = input.status;
    if (input.search) {
      where[Op.or] = [
        { display_name: { [Op.iLike]: `%${input.search}%` } },
        { email: { [Op.iLike]: `%${input.search}%` } },
        { phone: { [Op.iLike]: `%${input.search}%` } },
      ];
    }
    if (input.role) {
      const role = await models.Roles.findOne({ where: { code: input.role } });
      const assignments = role ? await models.UserRoles.findAll({ where: { role_id: role.id }, attributes: ['user_id'] }) : [];
      where.id = { [Op.in]: assignments.map((assignment) => assignment.user_id) };
    }
    const result = await models.Users.findAndCountAll({
      where,
      attributes: userAttributes,
      order: [['created_at', 'DESC']],
      limit,
      offset,
    });
    return { users: result.rows.map((user) => user.get({ plain: true })), meta: { page, limit, total: result.count } };
  },

  async getById(id) {
    const user = await models.Users.findByPk(id, { attributes: userAttributes });
    if (!user) throw new NotFoundError('User not found');
    const roles = await models.UserRoles.findAll({
      where: { user_id: id },
      include: [{ model: models.Roles, as: 'role', attributes: ['id', 'code', 'name', 'scope'] }],
    });
    return { ...user.get({ plain: true }), roles: roles.map((assignment) => assignment.role).filter(Boolean) };
  },

  async create(input, actorId) {
    const { authService } = await import('../auth/auth.service.js');
    const user = await authService.register({
      displayName: input.displayName,
      email: input.email,
      phone: input.phone,
      password: input.password,
      languageCode: input.languageCode || 'en',
    });
    if (input.roleId) await this.assignRole(user.id, input.roleId, actorId);
    return user;
  },

  async updateById(id, input) {
    const user = await models.Users.findByPk(id);
    if (!user) throw new NotFoundError('User not found');
    await user.update({
      ...(input.displayName !== undefined ? { display_name: input.displayName } : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.avatarFileId !== undefined ? { avatar_file_id: input.avatarFileId } : {}),
      updated_at: new Date(),
    });
    return safeUser(user);
  },

  async setStatus(id, status) {
    if (!['active', 'suspended', 'deactivated'].includes(status)) {
      throw new ValidationError([{ path: 'status', message: 'Invalid account status' }]);
    }
    const user = await models.Users.findByPk(id);
    if (!user) throw new NotFoundError('User not found');
    await user.update({ account_status: status, updated_at: new Date() });
    return safeUser(user);
  },

  async assignRole(userId, roleId, actorId) {
    const [user, role] = await Promise.all([
      models.Users.findByPk(userId),
      models.Roles.findByPk(roleId),
    ]);
    if (!user || !role) throw new NotFoundError('User or role not found');
    if (role.scope !== 'platform') throw new ValidationError([{ path: 'roleId', message: 'Only platform roles can be assigned here' }]);
    const [assignment] = await models.UserRoles.findOrCreate({
      where: { user_id: userId, role_id: roleId },
      defaults: { user_id: userId, role_id: roleId, assigned_by: actorId, assigned_at: new Date() },
    });
    return { userId: Number(userId), roleId: role.id, assigned: Boolean(assignment) };
  },

  async removeRole(userId, roleId) {
    const removed = await models.UserRoles.destroy({ where: { user_id: userId, role_id: roleId } });
    if (!removed) throw new NotFoundError('Role assignment not found');
    return { removed: true };
  },

  async setRolePermissions(roleId, permissionIds) {
    const transaction = await sequelize.transaction();
    try {
      const role = await models.Roles.findByPk(roleId, { transaction, lock: transaction.LOCK.UPDATE });
      if (!role) throw new NotFoundError('Role not found');
      const permissions = await models.Permissions.findAll({ where: { id: { [Op.in]: permissionIds } }, transaction });
      if (permissions.length !== permissionIds.length) throw new NotFoundError('One or more permissions were not found');
      await models.RolePermissions.destroy({ where: { role_id: roleId }, transaction });
      if (permissionIds.length) {
        await models.RolePermissions.bulkCreate(permissionIds.map((permissionId) => ({
          role_id: roleId,
          permission_id: permissionId,
        })), { transaction });
      }
      await transaction.commit();
      return { roleId: Number(roleId), permissionIds };
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async getRoles() {
    return models.Roles.findAll({ order: [['name', 'ASC']] });
  },

  async getPermissions() {
    return models.Permissions.findAll({ order: [['code', 'ASC']] });
  },
};
