import { models } from '../../database/model-registry.js';
import { pagination } from '../../shared/utils/http-response.js';
import { NotFoundError } from '../../shared/errors/app-errors.js';

export const notificationService = {
  async create({ userId, type, title, body = null, linkTo = null }) {
    return models.Notifications.create({
      user_id: userId,
      notification_type: type,
      title,
      body,
      link_to: linkTo,
      created_at: new Date(),
    });
  },

  async notify(userId, notification) {
    // Respect the user's notification preference when present.
    const preference = await models.UserPreferences.findOne({ where: { user_id: userId } });
    if (preference && preference.notifications_enabled === false) return null;
    return this.create({ userId, ...notification });
  },

  async list(userId, query) {
    const { limit, offset, page } = pagination(query);
    const where = { user_id: userId };
    if (query.unread === 'true' || query.unread === true) where.read_at = null;
    if (query.type) where.notification_type = query.type;
    const result = await models.Notifications.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      limit,
      offset,
    });
    return { data: result.rows, meta: { page, limit, total: result.count } };
  },

  async unreadCount(userId) {
    return models.Notifications.count({ where: { user_id: userId, read_at: null } });
  },

  async get(userId, id) {
    const notification = await models.Notifications.findOne({ where: { id, user_id: userId } });
    if (!notification) throw new NotFoundError('Notification not found');
    return notification;
  },

  async markRead(userId, id) {
    const notification = await this.get(userId, id);
    if (!notification.read_at) await notification.update({ read_at: new Date() });
    return notification;
  },

  async markAllRead(userId) {
    const [count] = await models.Notifications.update(
      { read_at: new Date() },
      { where: { user_id: userId, read_at: null } },
    );
    return { marked: count };
  },

  async remove(userId, id) {
    const notification = await this.get(userId, id);
    await notification.destroy();
    return { removed: true };
  },
};
