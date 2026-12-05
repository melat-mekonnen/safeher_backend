import { Op, fn, col } from 'sequelize';
import { models } from '../../database/model-registry.js';
import { PERMISSIONS } from '../../shared/constants/permissions.js';
import { AuthorizationError, NotFoundError } from '../../shared/errors/app-errors.js';

function canReadAnalytics(user) {
  return (user?.permissions || []).includes(PERMISSIONS.ANALYTICS_READ)
    || (user?.permissions || []).includes(PERMISSIONS.USERS_MANAGE)
    || (user?.permissions || []).includes(PERMISSIONS.MODERATION_MANAGE);
}

async function isOrgAdmin(userId, organizationId) {
  const member = await models.OrganizationMembers.findOne({
    where: { organization_id: organizationId, user_id: userId, membership_status: 'active' },
    include: [{
      model: models.OrganizationRoles,
      as: 'organizationRole',
      required: true,
      where: { code: { [Op.in]: ['owner', 'organization_admin'] } },
    }],
  });
  return Boolean(member);
}

function dateRange(query = {}) {
  const range = {};
  if (query.from) range[Op.gte] = new Date(query.from);
  if (query.to) {
    const to = new Date(query.to);
    to.setHours(23, 59, 59, 999);
    range[Op.lte] = to;
  }
  return Object.keys(range).length ? { [Op.and]: [range] } : {};
}

async function count(model, where = {}) {
  return model.count({ where });
}

async function groupCount(model, field, where = {}) {
  const rows = await model.findAll({
    attributes: [field, [fn('COUNT', col('id')), 'count']],
    where,
    group: [field],
    raw: true,
  });
  return Object.fromEntries(rows.map((row) => [row[field] ?? 'unknown', Number(row.count)]));
}

export const analyticsService = {
  assertPlatformAccess(user) {
    if (!canReadAnalytics(user)) throw new AuthorizationError('Analytics permission required');
  },

  async overview(query, user) {
    this.assertPlatformAccess(user);
    const created = dateRange(query);
    const inRange = (column) => (created[Op.and] ? { [column]: created } : {});
    const userWhere = inRange('created_at');
    const [
      totalUsers, totalOrganizations, activeOrganizations,
      totalPosts, publishedPosts, totalComments, openReports,
      totalEvents, publishedEvents, totalRegistrations,
      totalChallengeRooms, completedRooms, totalSubscriptions, activeSubscriptions,
      notificationsSent, notificationsRead,
    ] = await Promise.all([
      count(models.Users),
      count(models.Organizations),
      count(models.Organizations, { status: 'active' }),
      count(models.CommunityPosts),
      count(models.CommunityPosts, { post_status: 'published' }),
      count(models.CommunityComments),
      count(models.CommunityReports, { report_status: { [Op.in]: ['open', 'reviewing'] } }),
      count(models.Events),
      count(models.Events, { event_status: 'published' }),
      count(models.EventRegistrations, { registration_status: 'registered' }),
      count(models.ChallengeRooms),
      count(models.ChallengeRooms, { room_status: 'completed' }),
      count(models.Subscriptions),
      count(models.Subscriptions, { subscription_status: 'active' }),
      count(models.Notifications, inRange('created_at')),
      count(models.Notifications, { read_at: { [Op.ne]: null } }),
    ]);
    const [newUsersInRange, newOrganizationsInRange] = await Promise.all([
      count(models.Users, userWhere),
      count(models.Organizations, userWhere),
    ]);
    return {
      users: { total: totalUsers, newInRange: newUsersInRange, activeAccounts: await count(models.Users, { account_status: 'active' }) },
      organizations: { total: totalOrganizations, active: activeOrganizations, newInRange: newOrganizationsInRange },
      community: { posts: totalPosts, publishedPosts, comments: totalComments, openReports },
      events: { total: totalEvents, published: publishedEvents, registrations: totalRegistrations },
      challenges: { rooms: totalChallengeRooms, completed: completedRooms },
      subscriptions: { total: totalSubscriptions, active: activeSubscriptions },
      notifications: { sent: notificationsSent, read: notificationsRead },
    };
  },

  async users(query, user) {
    this.assertPlatformAccess(user);
    const created = dateRange(query);
    const where = created[Op.and] ? { created_at: created } : {};
    const [byStatus, byRole] = await Promise.all([
      groupCount(models.Users, 'account_status', where),
      models.UserRoles.findAll({
        attributes: ['role_id', [fn('COUNT', col('id')), 'count']],
        group: ['role_id'],
        raw: true,
      }).then(async (rows) => {
        const roles = await models.Roles.findAll({ where: { id: { [Op.in]: rows.map((row) => row.role_id) } } });
        const roleById = new Map(roles.map((role) => [role.id, role.code]));
        return Object.fromEntries(rows.map((row) => [roleById.get(row.role_id) || row.role_id, Number(row.count)]));
      }),
    ]);
    return {
      total: await count(models.Users, where),
      byAccountStatus: byStatus,
      byRole,
    };
  },

  async community(query, user) {
    this.assertPlatformAccess(user);
    const created = dateRange(query);
    const where = created[Op.and] ? { created_at: created } : {};
    const [postsByStatus, commentsByStatus, reportsByStatus, topTopics] = await Promise.all([
      groupCount(models.CommunityPosts, 'post_status', where),
      groupCount(models.CommunityComments, 'comment_status', where),
      groupCount(models.CommunityReports, 'report_status', created[Op.and] ? { created_at: created } : {}),
      models.CommunityPosts.findAll({
        attributes: ['topic_id', [fn('COUNT', col('id')), 'count']],
        where,
        group: ['topic_id'],
        order: [[fn('COUNT', col('id')), 'DESC']],
        limit: 10,
        raw: true,
      }),
    ]);
    const topicIds = topTopics.map((row) => row.topic_id);
    const topics = topicIds.length ? await models.DiscussionTopics.findAll({ where: { id: { [Op.in]: topicIds } } }) : [];
    const topicById = new Map(topics.map((topic) => [topic.id, topic]));
    return {
      postsByStatus,
      commentsByStatus,
      reportsByStatus,
      topTopics: topTopics.map((row) => ({
        topicId: row.topic_id,
        posts: Number(row.count),
        categoryId: topicById.get(row.topic_id)?.category_id || null,
      })),
    };
  },

  async learning(_query, user) {
    this.assertPlatformAccess(user);
    const [lessonProgress, quizAttempts, scenarioAttempts, quizzes] = await Promise.all([
      models.LessonProgress.findAll({
        attributes: ['progress_status', [fn('COUNT', col('id')), 'count']],
        group: ['progress_status'],
        raw: true,
      }),
      models.QuizAttempts.findAll({
        attributes: ['attempt_status', [fn('COUNT', col('id')), 'count']],
        group: ['attempt_status'],
        raw: true,
      }),
      models.ScenarioAttempts.findAll({
        attributes: ['attempt_status', [fn('COUNT', col('id')), 'count']],
        group: ['attempt_status'],
        raw: true,
      }),
      count(models.Quizzes, { status: 'published' }),
    ]);
    return {
      lessonProgress: Object.fromEntries(lessonProgress.map((row) => [row.progress_status, Number(row.count)])),
      quizAttempts: Object.fromEntries(quizAttempts.map((row) => [row.attempt_status, Number(row.count)])),
      scenarioAttempts: Object.fromEntries(scenarioAttempts.map((row) => [row.attempt_status, Number(row.count)])),
      publishedQuizzes: quizzes,
    };
  },

  async challenges(query, user) {
    this.assertPlatformAccess(user);
    const [roomsByStatus, submissions, avgScore] = await Promise.all([
      groupCount(models.ChallengeRooms, 'room_status'),
      count(models.ChallengeSubmissions),
      models.SubmissionScores.findAll({
        attributes: [[fn('AVG', col('score')), 'avg'], [fn('SUM', col('score')), 'total']],
        raw: true,
      }).then((rows) => ({
        averageScore: rows[0]?.avg ? Number(Number(rows[0].avg).toFixed(2)) : 0,
        totalScore: rows[0]?.total ? Number(rows[0].total) : 0,
      })),
    ]);
    return {
      roomsByStatus,
      submissions,
      scoring: avgScore,
    };
  },

  async events(query, user) {
    this.assertPlatformAccess(user);
    const [eventsByStatus, eventsByType, registrationsByStatus] = await Promise.all([
      groupCount(models.Events, 'event_status'),
      groupCount(models.Events, 'event_type'),
      groupCount(models.EventRegistrations, 'registration_status'),
    ]);
    return { eventsByStatus, eventsByType, registrationsByStatus };
  },

  async organizations(query, user) {
    this.assertPlatformAccess(user);
    const [byStatus, byType, memberCount] = await Promise.all([
      groupCount(models.Organizations, 'status'),
      groupCount(models.Organizations, 'organization_type_id'),
      count(models.OrganizationMembers, { membership_status: 'active' }),
    ]);
    const typeIds = Object.keys(byType).map(Number).filter((id) => !Number.isNaN(id));
    const types = typeIds.length ? await models.OrganizationTypes.findAll({ where: { id: { [Op.in]: typeIds } } }) : [];
    const typeById = new Map(types.map((type) => [type.id, type.code]));
    return {
      organizationsByStatus: byStatus,
      organizationsByType: Object.fromEntries(Object.entries(byType).map(([key, value]) => [typeById.get(Number(key)) || key, value])),
      activeMembers: memberCount,
    };
  },

  async engagement(query, user) {
    this.assertPlatformAccess(user);
    const created = dateRange(query);
    const eventWhere = created[Op.and] ? { occurred_at: created } : {};
    const [analyticsEvents, eventCodes, notificationsRead, notificationsUnread] = await Promise.all([
      count(models.AnalyticsEvents, eventWhere),
      groupCount(models.AnalyticsEvents, 'event_code', eventWhere),
      count(models.Notifications, { read_at: { [Op.ne]: null } }),
      count(models.Notifications, { read_at: null }),
    ]);
    return {
      analyticsEvents,
      eventsByCode: eventCodes,
      notifications: { read: notificationsRead, unread: notificationsUnread },
    };
  },

  async subscriptions(query, user) {
    this.assertPlatformAccess(user);
    const [plans, subscriptionsByStatus, invoicesByStatus, paymentsByStatus] = await Promise.all([
      count(models.SubscriptionPlans, { is_active: true }),
      groupCount(models.Subscriptions, 'subscription_status'),
      groupCount(models.Invoices, 'invoice_status'),
      groupCount(models.Payments, 'payment_status'),
    ]);
    return {
      activePlans: plans,
      subscriptionsByStatus,
      invoicesByStatus,
      paymentsByStatus,
    };
  },

  // Organization-scoped analytics for org admins.
  async organizationScope(organizationId, user) {
    const org = await models.Organizations.findByPk(organizationId);
    if (!org) throw new NotFoundError('Organization not found');
    const privileged = canReadAnalytics(user) || await isOrgAdmin(user.id, organizationId);
    if (!privileged) throw new AuthorizationError('Organization analytics access denied');
    const [members, programs, events, participants, registrations] = await Promise.all([
      count(models.OrganizationMembers, { organization_id: organizationId, membership_status: 'active' }),
      count(models.OrganizationPrograms, { organization_id: organizationId }),
      count(models.Events, { organization_id: organizationId }),
      count(models.ProgramParticipants, { participation_status: 'active' }),
      models.EventRegistrations.count({
        where: { event_id: { [Op.in]: (await models.Events.findAll({ where: { organization_id: organizationId }, attributes: ['id'] })).map((event) => event.id) } },
      }),
    ]);
    return {
      organizationId,
      members,
      programs,
      events,
      programParticipants: participants,
      eventRegistrations: registrations,
    };
  },
};
