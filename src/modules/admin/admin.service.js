import { Op, fn, col } from 'sequelize';
import { models } from '../../database/model-registry.js';
import { pagination } from '../../shared/utils/http-response.js';
import { NotFoundError } from '../../shared/errors/app-errors.js';
import { recordAudit } from '../../shared/utils/audit.js';

export const adminService = {
  async listAuditLogs(query = {}) {
    const { limit, offset, page } = pagination(query);
    const where = {};
    if (query.actorId) where.actor_id = query.actorId;
    if (query.entityType) where.entity_type = query.entityType;
    if (query.action) where.action = { [Op.iLike]: `%${query.action}%` };
    if (query.from || query.to) {
      where.created_at = {
        ...(query.from ? { [Op.gte]: new Date(query.from) } : {}),
        ...(query.to ? { [Op.lte]: new Date(query.to) } : {}),
      };
    }
    const result = await models.AuditLogs.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      limit,
      offset,
    });
    const actorIds = [...new Set(result.rows.map((row) => row.actor_id).filter(Boolean))];
    const actors = actorIds.length
      ? await models.Users.findAll({ where: { id: { [Op.in]: actorIds } }, attributes: ['id', 'display_name'] })
      : [];
    const actorById = new Map(actors.map((actor) => [actor.id, actor.display_name]));
    const data = result.rows.map((row) => ({
      ...row.get({ plain: true }),
      actorName: actorById.get(row.actor_id) || null,
    }));
    return { data, meta: { page, limit, total: result.count } };
  },

  async auditLog(id) {
    const log = await models.AuditLogs.findByPk(id);
    if (!log) throw new NotFoundError('Audit log not found');
    return log;
  },

  async platformStats() {
    const [usersByStatus, roles, pendingOrgs, pendingReports, pendingApplications] = await Promise.all([
      models.Users.findAll({
        attributes: ['account_status', [fn('COUNT', col('id')), 'count']],
        group: ['account_status'],
        raw: true,
      }),
      models.Roles.findAll({ attributes: ['id', 'code', 'name', 'scope'] }),
      models.Organizations.count({ where: { status: 'pending' } }),
      models.CommunityReports.count({ where: { report_status: { [Op.in]: ['open', 'reviewing'] } } }),
      models.PartnershipApplications.count({ where: { application_status: 'pending' } }),
    ]);
    const recentActions = await models.AuditLogs.findAll({
      attributes: ['action', [fn('COUNT', col('id')), 'count']],
      where: { created_at: { [Op.gte]: new Date(Date.now() - 7 * 86400000) } },
      group: ['action'],
      order: [[fn('COUNT', col('id')), 'DESC']],
      limit: 20,
      raw: true,
    });
    return {
      usersByStatus: Object.fromEntries(usersByStatus.map((row) => [row.account_status, Number(row.count)])),
      roles: roles.map((role) => role.get({ plain: true })),
      pendingReviews: {
        organizations: pendingOrgs,
        communityReports: pendingReports,
        partnershipApplications: pendingApplications,
      },
      recentAuditActions: recentActions.map((row) => ({ action: row.action, count: Number(row.count) })),
    };
  },

  async recordSystemEvent(actorId, action, entityType, entityId, request) {
    return recordAudit({ actorId, action, entityType, entityId, request });
  },
};
