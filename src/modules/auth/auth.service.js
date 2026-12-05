import { Op } from 'sequelize';
import { sequelize } from '../../database/sequelize.js';
import { authRepository } from './auth.repository.js';
import { AuthenticationError, AuthorizationError, ConflictError, ValidationError, NotImplementedError } from '../../shared/errors/app-errors.js';
import { createAccessToken, hashPassword, verifyPassword } from '../../shared/utils/tokens.js';
import { LANGUAGES } from '../../shared/constants/permissions.js';

const publicUser = (user) => {
  const data = user.get({ plain: true });
  delete data.password_hash;
  return data;
};

function assertActive(user) {
  if (!user || user.account_status !== 'active') throw new AuthenticationError('Invalid credentials or inactive account');
}

export const authService = {
  async register(input) {
    const transaction = await sequelize.transaction();
    try {
      if (input.languageCode && !LANGUAGES.includes(input.languageCode)) {
        throw new ValidationError([{ path: 'languageCode', message: 'Unsupported language code' }]);
      }
      if (input.email && await authRepository.findUserByEmail(input.email, transaction)) throw new ConflictError('Email is already registered');
      if (input.phone && await authRepository.findUserByPhone(input.phone, transaction)) throw new ConflictError('Phone is already registered');
      const role = await authRepository.findPublicRole(transaction);
      if (!role) throw new ConflictError('Default public_user role is not configured');
      const language = await authRepository.findLanguage(input.languageCode || 'en', transaction);
      if (!language) throw new ConflictError('Requested language is not configured');
      const user = await authRepository.createUser({
        display_name: input.displayName,
        email: input.email || null,
        phone: input.phone || null,
        password_hash: await hashPassword(input.password),
        account_status: 'active',
        created_at: new Date(),
      }, transaction);
      await authRepository.assignRole({
        user_id: user.id,
        role_id: role.id,
        assigned_at: new Date(),
      }, transaction);
      await authRepository.createPreference({
        user_id: user.id,
        language_id: language.id,
        updated_at: new Date(),
      }, transaction);
      await transaction.commit();
      return publicUser(user);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async login(identifier, password) {
    const user = await authRepository.findLoginUser(identifier);
    if (!user || !user.password_hash || !(await verifyPassword(password, user.password_hash))) {
      throw new AuthenticationError('Invalid credentials');
    }
    assertActive(user);
    const accessToken = createAccessToken({ sub: String(user.id), type: 'access' });
    const access = await authRepository.permissionsForUser(user.id);
    return { accessToken, tokenType: 'Bearer', user: publicUser(user), roles: access.roles, permissions: access.permissions };
  },

  async currentUser(userId) {
    const user = await authRepository.findUserById(userId);
    if (!user) throw new AuthenticationError();
    assertActive(user);
    return publicUser(user);
  },

  async changePassword(userId, currentPassword, newPassword) {
    const user = await authRepository.findUserById(userId);
    if (!user || !user.password_hash || !(await verifyPassword(currentPassword, user.password_hash))) {
      throw new AuthenticationError('Current password is incorrect');
    }
    user.password_hash = await hashPassword(newPassword);
    user.updated_at = new Date();
    await user.save();
    return { changed: true };
  },

  async requireAdmin(user) {
    if (!user?.permissions?.some((permission) => [ 'users.manage', 'roles.manage' ].includes(permission))) {
      throw new AuthorizationError();
    }
  },

  safeUser,
};

export function safeUser(user) {
  return publicUser(user);
}

export function unavailableTokenStorage(feature) {
  throw new NotImplementedError(`${feature} requires approved persistent token storage, which is not present in the DBML schema`);
}

export function userWhereFilters(query) {
  const where = {};
  if (query.status) where.account_status = query.status;
  if (query.search) {
    where[Op.or] = [
      { display_name: { [Op.iLike]: `%${query.search}%` } },
      { email: { [Op.iLike]: `%${query.search}%` } },
      { phone: { [Op.iLike]: `%${query.search}%` } },
    ];
  }
  return where;
}
