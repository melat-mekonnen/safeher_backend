import { Op, fn, col } from 'sequelize';
import { models } from '../../database/model-registry.js';
import { sequelize } from '../../database/sequelize.js';
import { ConflictError, NotFoundError, ValidationError } from '../../shared/errors/app-errors.js';
import { pagination } from '../../shared/utils/http-response.js';
import { pickTranslation, saveTranslationRows, getLanguageId, assertLanguageCode } from '../../shared/utils/translations.js';
import { recordAudit } from '../../shared/utils/audit.js';

const now = () => new Date();
const REVIEW_DECISIONS = ['uphold', 'dismiss', 'edit_required', 'escalate'];
const CONTENT_DECISIONS = ['approve', 'reject', 'hide', 'restore'];

const REPORT_STATUS_BY_DECISION = {
  uphold: 'resolved',
  dismiss: 'dismissed',
  edit_required: 'resolved',
  escalate: 'reviewing',
};

const CONTENT_STATUS_BY_DECISION = {
  approve: 'published',
  reject: 'removed',
  hide: 'hidden',
  restore: 'published',
};

async function serializeReport(report, lang = 'en') {
  const plain = report.get ? report.get({ plain: true }) : report;
  const [reason, post, comment] = await Promise.all([
    models.ReportReasons.findByPk(plain.reason_id),
    plain.post_id ? models.CommunityPosts.findByPk(plain.post_id, { attributes: ['id', 'post_status', 'content'] }) : null,
    plain.comment_id ? models.CommunityComments.findByPk(plain.comment_id, { attributes: ['id', 'comment_status', 'content'] }) : null,
  ]);
  return {
    ...plain,
    reason: reason ? { id: reason.id, code: reason.code, translation: await pickTranslation(models.ReportReasonTranslations, 'reason_id', reason.id, lang) } : null,
    post: post ? { id: post.id, postStatus: post.post_status, excerpt: (post.content || '').slice(0, 200) } : null,
    comment: comment ? { id: comment.id, commentStatus: comment.comment_status, excerpt: (comment.content || '').slice(0, 200) } : null,
  };
}

async function applyReportDecision(report, decision, moderatorId, transaction) {
  const review = await models.ModerationReviews.create({
    report_id: report.id,
    moderator_id: moderatorId,
    decision,
    review_note: null,
    reviewed_at: now(),
  }, { transaction });
  await report.update({ report_status: REPORT_STATUS_BY_DECISION[decision] || 'reviewing' }, { transaction });
  if (decision === 'uphold' || decision === 'edit_required') {
    if (report.post_id) {
      await models.CommunityPosts.update({ post_status: 'hidden', updated_at: now() }, { where: { id: report.post_id }, transaction });
    }
    if (report.comment_id) {
      await models.CommunityComments.update({ comment_status: 'hidden', updated_at: now() }, { where: { id: report.comment_id }, transaction });
    }
  } else if (decision === 'dismiss') {
    // Restore content that was hidden pending review.
    if (report.post_id) {
      await models.CommunityPosts.update({ post_status: 'published', updated_at: now() }, { where: { id: report.post_id, post_status: 'hidden' }, transaction });
    }
    if (report.comment_id) {
      await models.CommunityComments.update({ comment_status: 'published', updated_at: now() }, { where: { id: report.comment_id, comment_status: 'hidden' }, transaction });
    }
  }
  return review;
}

export const moderationService = {
  async listReports(query = {}) {
    const lang = assertLanguageCode(query.lang);
    const { limit, offset, page } = pagination(query);
    const where = {};
    if (query.status) where.report_status = query.status;
    if (query.postId) where.post_id = query.postId;
    if (query.commentId) where.comment_id = query.commentId;
    if (query.type === 'post') where.post_id = { [Op.ne]: null };
    if (query.type === 'comment') where.comment_id = { [Op.ne]: null };
    const result = await models.CommunityReports.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      limit,
      offset,
    });
    const data = await Promise.all(result.rows.map((report) => serializeReport(report, lang)));
    return { data, meta: { page, limit, total: result.count } };
  },

  async getReport(id, lang = 'en') {
    const report = await models.CommunityReports.findByPk(id);
    if (!report) throw new NotFoundError('Report not found');
    const reviews = await models.ModerationReviews.findAll({
      where: { report_id: report.id },
      order: [['reviewed_at', 'DESC']],
    });
    return { ...(await serializeReport(report, lang)), reviews };
  },

  async reviewReport(id, moderator, input, request) {
    if (!REVIEW_DECISIONS.includes(input.decision)) {
      throw new ValidationError([{ path: 'decision', message: `Must be one of: ${REVIEW_DECISIONS.join(', ')}` }]);
    }
    const transaction = await sequelize.transaction();
    try {
      const report = await models.CommunityReports.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
      if (!report) throw new NotFoundError('Report not found');
      if (['resolved', 'dismissed'].includes(report.report_status)) {
        throw new ConflictError('Report has already been resolved');
      }
      const review = await applyReportDecision(report, input.decision, moderator.id, transaction);
      if (input.reviewNote) await review.update({ review_note: input.reviewNote }, { transaction });
      await recordAudit({
        actorId: moderator.id,
        action: `moderation.report.${input.decision}`,
        entityType: 'community_report',
        entityId: report.id,
        summary: input.reviewNote || `Report ${id} ${input.decision}`,
        request,
      });
      await transaction.commit();
      return this.getReport(id);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async listPending(query = {}) {
    const { limit, offset, page } = pagination(query);
    const postWhere = { post_status: 'pending' };
    const commentWhere = { comment_status: 'pending' };
    const [posts, comments, postCount, commentCount] = await Promise.all([
      models.CommunityPosts.findAll({ where: postWhere, order: [['created_at', 'ASC']], limit, offset }),
      models.CommunityComments.findAll({ where: commentWhere, order: [['created_at', 'ASC']], limit, offset }),
      models.CommunityPosts.count({ where: postWhere }),
      models.CommunityComments.count({ where: commentWhere }),
    ]);
    const aliasIds = [...new Set([...posts.map((p) => p.alias_id), ...comments.map((c) => c.alias_id)])];
    const aliases = aliasIds.length
      ? await models.CommunityAliases.findAll({ where: { id: { [Op.in]: aliasIds } } })
      : [];
    const aliasById = new Map(aliases.map((alias) => [alias.id, alias]));
    return {
      data: {
        posts: posts.map((post) => ({
          id: post.id,
          topicId: post.topic_id,
          content: post.content,
          author: aliasById.get(post.alias_id) ? { alias: aliasById.get(post.alias_id).alias } : null,
          createdAt: post.created_at,
        })),
        comments: comments.map((comment) => ({
          id: comment.id,
          postId: comment.post_id,
          parentCommentId: comment.parent_comment_id,
          content: comment.content,
          author: aliasById.get(comment.alias_id) ? { alias: aliasById.get(comment.alias_id).alias } : null,
          createdAt: comment.created_at,
        })),
      },
      meta: { page, limit, total: postCount + commentCount },
    };
  },

  async decidePost(id, moderator, input, request) {
    if (!CONTENT_DECISIONS.includes(input.decision)) {
      throw new ValidationError([{ path: 'decision', message: `Must be one of: ${CONTENT_DECISIONS.join(', ')}` }]);
    }
    const post = await models.CommunityPosts.findByPk(id);
    if (!post) throw new NotFoundError('Post not found');
    const status = CONTENT_STATUS_BY_DECISION[input.decision];
    await sequelize.transaction(async (transaction) => {
      await post.update({ post_status: status, updated_at: now() }, { transaction });
      const latestCheck = await models.ModerationChecks.findOne({
        where: { post_id: post.id },
        order: [['checked_at', 'DESC']],
        transaction,
      });
      await models.ModerationReviews.create({
        moderation_check_id: latestCheck?.id || null,
        moderator_id: moderator.id,
        decision: input.decision,
        review_note: input.note || null,
        reviewed_at: now(),
      }, { transaction });
    });
    await recordAudit({
      actorId: moderator.id,
      action: `moderation.post.${input.decision}`,
      entityType: 'community_post',
      entityId: post.id,
      summary: input.note || `Post ${id} ${input.decision}`,
      request,
    });
    return { id: post.id, postStatus: status };
  },

  async decideComment(id, moderator, input, request) {
    if (!CONTENT_DECISIONS.includes(input.decision)) {
      throw new ValidationError([{ path: 'decision', message: `Must be one of: ${CONTENT_DECISIONS.join(', ')}` }]);
    }
    const comment = await models.CommunityComments.findByPk(id);
    if (!comment) throw new NotFoundError('Comment not found');
    const status = CONTENT_STATUS_BY_DECISION[input.decision];
    await sequelize.transaction(async (transaction) => {
      await comment.update({ comment_status: status, updated_at: now() }, { transaction });
      const latestCheck = await models.ModerationChecks.findOne({
        where: { comment_id: comment.id },
        order: [['checked_at', 'DESC']],
        transaction,
      });
      await models.ModerationReviews.create({
        moderation_check_id: latestCheck?.id || null,
        moderator_id: moderator.id,
        decision: input.decision,
        review_note: input.note || null,
        reviewed_at: now(),
      }, { transaction });
    });
    await recordAudit({
      actorId: moderator.id,
      action: `moderation.comment.${input.decision}`,
      entityType: 'community_comment',
      entityId: comment.id,
      summary: input.note || `Comment ${id} ${input.decision}`,
      request,
    });
    return { id: comment.id, commentStatus: status };
  },

  async contentHistory(kind, id) {
    const contentWhere = kind === 'post' ? { post_id: id, comment_id: null } : { comment_id: id, post_id: null };
    const [checks, reports] = await Promise.all([
      models.ModerationChecks.findAll({
        where: kind === 'post' ? { post_id: id } : { comment_id: id },
        order: [['checked_at', 'DESC']],
      }),
      models.CommunityReports.findAll({ where: contentWhere, attributes: ['id'] }),
    ]);
    const reportIds = reports.map((report) => report.id);
    const checkIds = checks.map((check) => check.id);
    const reviewWhere = [];
    if (reportIds.length) reviewWhere.push({ report_id: { [Op.in]: reportIds } });
    if (checkIds.length) reviewWhere.push({ moderation_check_id: { [Op.in]: checkIds } });
    const reviews = reviewWhere.length
      ? await models.ModerationReviews.findAll({
          where: { [Op.or]: reviewWhere },
          order: [['reviewed_at', 'DESC']],
        })
      : [];
    return { checks, reviews };
  },

  async listRules(query = {}) {
    const lang = assertLanguageCode(query.lang);
    const { limit, offset, page } = pagination(query);
    const where = {};
    if (query.category) where.rule_category = query.category;
    if (query.enabled !== undefined) where.is_enabled = query.enabled === 'true' || query.enabled === true;
    const result = await models.ModerationRules.findAndCountAll({
      where,
      order: [['rule_code', 'ASC']],
      limit,
      offset,
    });
    const data = await Promise.all(result.rows.map(async (rule) => ({
      ...rule.get({ plain: true }),
      translation: await pickTranslation(models.ModerationRuleTranslations, 'rule_id', rule.id, lang),
      terms: await models.ModerationRuleTerms.findAll({ where: { rule_id: rule.id, is_active: true } }),
    })));
    return { data, meta: { page, limit, total: result.count } };
  },

  async createRule(input, actorId) {
    const transaction = await sequelize.transaction();
    try {
      const rule = await models.ModerationRules.create({
        rule_code: input.ruleCode,
        rule_category: input.ruleCategory,
        action: input.action,
        severity: input.severity,
        is_enabled: input.isEnabled ?? true,
        created_by: actorId,
        created_at: now(),
      }, { transaction });
      await saveTranslationRows(models.ModerationRuleTranslations, 'rule_id', rule.id, input.translations, [
        'label', 'explanation', 'reviewer_guidance',
      ], transaction);
      await saveTerms(rule.id, input.terms, transaction);
      await transaction.commit();
      return rule;
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async updateRule(id, input, actorId) {
    const rule = await models.ModerationRules.findByPk(id);
    if (!rule) throw new NotFoundError('Moderation rule not found');
    const transaction = await sequelize.transaction();
    try {
      await rule.update({
        ...(input.ruleCategory !== undefined ? { rule_category: input.ruleCategory } : {}),
        ...(input.action !== undefined ? { action: input.action } : {}),
        ...(input.severity !== undefined ? { severity: input.severity } : {}),
        ...(input.isEnabled !== undefined ? { is_enabled: input.isEnabled } : {}),
        updated_by: actorId,
        updated_at: now(),
      }, { transaction });
      await saveTranslationRows(models.ModerationRuleTranslations, 'rule_id', id, input.translations, [
        'label', 'explanation', 'reviewer_guidance',
      ], transaction);
      if (input.terms) await saveTerms(id, input.terms, transaction);
      await transaction.commit();
      return rule;
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async stats() {
    const [reportsByStatus, pendingPosts, pendingComments, openChecks, reviews] = await Promise.all([
      models.CommunityReports.findAll({
        attributes: ['report_status', [fn('COUNT', col('id')), 'count']],
        group: ['report_status'],
        raw: true,
      }),
      models.CommunityPosts.count({ where: { post_status: 'pending' } }),
      models.CommunityComments.count({ where: { comment_status: 'pending' } }),
      models.ModerationChecks.count({ where: { result: { [Op.in]: ['review', 'block'] } } }),
      models.ModerationReviews.count(),
    ]);
    const byStatus = Object.fromEntries(reportsByStatus.map((row) => [row.report_status, Number(row.count)]));
    return {
      reports: {
        total: Object.values(byStatus).reduce((sum, count) => sum + count, 0),
        open: byStatus.open || 0,
        reviewing: byStatus.reviewing || 0,
        resolved: byStatus.resolved || 0,
        dismissed: byStatus.dismissed || 0,
      },
      pendingContent: { posts: pendingPosts, comments: pendingComments },
      flaggedChecks: openChecks,
      reviewsRecorded: reviews,
    };
  },
};

async function saveTerms(ruleId, terms, transaction) {
  for (const term of terms || []) {
    const languageId = await getLanguageId(term.languageCode, transaction);
    await models.ModerationRuleTerms.upsert({
      rule_id: ruleId,
      language_id: languageId,
      term_pattern: term.termPattern,
      match_type: term.matchType || 'phrase',
      is_active: term.isActive ?? true,
      created_at: now(),
    }, { transaction });
  }
}
