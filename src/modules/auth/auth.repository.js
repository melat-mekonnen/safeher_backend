import { Op } from 'sequelize';
import { models } from '../../database/model-registry.js';

export const authRepository = {
  findLoginUser(identifier, transaction) {
    return models.Users.findOne({
      where: { [Op.or]: [{ email: identifier }, { phone: identifier }] },
      transaction,
    });
  },

  findUserByEmail(email, transaction) {
    return models.Users.findOne({ where: { email }, transaction });
  },

  findUserByPhone(phone, transaction) {
    return models.Users.findOne({ where: { phone }, transaction });
  },

  findUserById(id, transaction) {
    return models.Users.findByPk(id, { transaction });
  },

  findPublicRole(transaction) {
    return models.Roles.findOne({ where: { code: 'public_user', scope: 'platform' }, transaction });
  },

  findLanguage(code, transaction) {
    return models.Languages.findOne({ where: { code, is_active: true }, transaction });
  },

  createUser(values, transaction) {
    return models.Users.create(values, { transaction });
  },

  createPreference(values, transaction) {
    return models.UserPreferences.create(values, { transaction });
  },

  assignRole(values, transaction) {
    return models.UserRoles.create(values, { transaction });
  },

  async permissionsForUser(userId) {
    const assignments = await models.UserRoles.findAll({
      where: { user_id: userId },
      include: [{
        model: models.Roles,
        as: 'role',
        required: true,
        include: [{
          model: models.RolePermissions,
          as: 'rolePermissionsViaRoleId',
          required: false,
          include: [{
            model: models.Permissions,
            as: 'permission',
            required: true,
          }],
        }],
      }],
    });
    const permissions = new Set();
    const roles = [];
    for (const assignment of assignments) {
      if (!assignment.role) continue;
      roles.push(assignment.role.code);
      for (const link of assignment.role.rolePermissionsViaRoleId || []) {
        if (link.permission?.code) permissions.add(link.permission.code);
      }
    }
    return { roles, permissions: [...permissions] };
  },
};
