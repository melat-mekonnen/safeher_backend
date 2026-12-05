import { Op, fn, col } from 'sequelize';
import { randomBytes } from 'node:crypto';
import { models } from '../../database/model-registry.js';
import { sequelize } from '../../database/sequelize.js';
import { ConflictError, NotFoundError, ValidationError, AuthorizationError } from '../../shared/errors/app-errors.js';
import { pagination } from '../../shared/utils/http-response.js';
import { getLanguageId, pickTranslation, saveTranslationRows, assertLanguageCode } from '../../shared/utils/translations.js';
import { PERMISSIONS } from '../../shared/constants/permissions.js';

const POST_REACTION_TYPES = ['support', 'helpful', 'agree'];
const now = () => new Date();

function canModerate(user) {
  return (user?.permissions || []).includes(PERMISSIONS.MODERATION_MANAGE)
    || (user?.permissions || []).includes(PERMISSIONS.COMMUNITY_MANAGE);
}

async function ensureAlias(userId, input = {}) {
  let alias = await models.CommunityAliases.findOne({ where: { user_id: userId } });
  if (alias) {
    if (input.alias && input.alias !== alias.alias) {
      const clash = await models.CommunityAliases.findOne({ where: { alias: input.alias } });
      if (clash) throw new ConflictError('Alias is already in use');
      await alias.update({ alias: input.alias, ...(input.avatarKey !== undefined ? { avatar_key: input.avatarKey } : {}) });
    } else if (input.avatarKey !== undefined) {
      await alias.update({ avatar_key: input.avatarKey });
    }
    return alias;
  }
  const aliasName = input.alias || `Anonymous-${randomBytes(3).toString('hex')}`;
  const clash = await models.CommunityAliases.findOne({ where: { alias: aliasName } });
  if (clash) throw new ConflictError('Alias is already in use');
  return models.CommunityAliases.create({
    user_id: userId,
    alias: aliasName,
    avatar_key: input.avatarKey || null,
    created_at: now(),
  });
}

function authorOf(alias) {
  if (!alias) return null;
  return { alias: alias.alias, avatarKey: alias.avatar_key || null };
}

async function reactionCounts(model, foreignKey, ids) {
  if (!ids.length) return new Map();
  const rows = await model.findAll({
    attributes: [foreignKey, 'reaction_type', [fn('COUNT', col('id')), 'count']],
    where: { [foreignKey]: { [Op.in]: ids } },
    group: [foreignKey, 'reaction_type'],
    raw: true,
  });
  const map = new Map();
  for (const row of rows) {
    if (!map.has(row[foreignKey])) map.set(row[foreignKey], {});
    map.get(row[foreignKey])[row.reaction_type] = Number(row.count);
  }
  return map;
}

async function commentCounts(postIds) {
  if (!postIds.length) return new Map();
  const rows = await models.CommunityComments.findAll({
    attributes: ['post_id', [fn('COUNT', col('id')), 'count']],
    where: { post_id: { [Op.in]: postIds }, comment_status: 'published' },
    group: ['post_id'],
    raw: true,
  });
  return new Map(rows.map((row) => [row.post_id, Number(row.count)]));
}

async function serializePost(post, { viewerId, lang = 'en' } = {}) {
  const plain = post.get ? post.get({ plain: true }) : post;
  const [alias, topic, counts, mine, cCounts] = await Promise.all([
    models.CommunityAliases.findByPk(plain.alias_id),
    models.DiscussionTopics.findByPk(plain.topic_id),
    reactionCounts(models.PostReactions, 'post_id', [plain.id]),
    viewerId ? models.PostReactions.findOne({ where: { post_id: plain.id, user_id: viewerId } }) : null,
    commentCounts([plain.id]),
  ]);
  const topicTranslation = topic ? await pickTranslation(models.DiscussionTopicTranslations, 'topic_id', topic.id, lang) : null;
  const { alias_id: _aliasId, ...rest } = plain;
  return {
    ...rest,
    author: authorOf(alias),
    topic: topic ? { id: topic.id, status: topic.status, translation: topicTranslation } : null,
    commentCount: cCounts.get(plain.id) || 0,
    reactions: counts.get(plain.id) || {},
    myReaction: mine?.reaction_type || null,
  };
}

async function serializeComment(comment, { viewerId, _lang = 'en' } = {}) {
  const plain = comment.get ? comment.get({ plain: true }) : comment;
  const [alias, counts, mine] = await Promise.all([
    models.CommunityAliases.findByPk(plain.alias_id),
    reactionCounts(models.CommentReactions, 'comment_id', [plain.id]),
    viewerId ? models.CommentReactions.findOne({ where: { comment_id: plain.id, user_id: viewerId } }) : null,
  ]);
  const { alias_id: _aliasId, ...rest } = plain;
  return {
    ...rest,
    author: authorOf(alias),
    reactions: counts.get(plain.id) || {},
    myReaction: mine?.reaction_type || null,
  };
}

// Scans enabled moderation rule terms against content. Returns the highest severity match or null.
export async function scanContent(content, languageId = null) {
  const rules = await models.ModerationRules.findAll({ where: { is_enabled: true } });
  if (!rules.length) return null;
  const terms = await models.ModerationRuleTerms.findAll({
    where: {
      rule_id: { [Op.in]: rules.map((rule) => rule.id) },
      is_active: true,
      ...(languageId ? { language_id: { [Op.in]: [languageId] } } : {}),
    },
  });
  const termsByRule = new Map();
  for (const term of terms) {
    if (!termsByRule.has(term.rule_id)) termsByRule.set(term.rule_id, []);
    termsByRule.get(term.rule_id).push(term);
  }
  const text = (content || '').toLowerCase();
  const severityRank = { low: 1, medium: 2, high: 3, critical: 4 };
  let worst = null;
  for (const rule of rules) {
    const hit = (termsByRule.get(rule.id) || []).some((term) => {
      const pattern = (term.term_pattern || '').toLowerCase();
      if (!pattern) return false;
      if (term.match_type === 'exact') return text === pattern;
      return text.includes(pattern);
    });
    if (hit && (!worst || (severityRank[rule.severity] || 0) > (severityRank[worst.severity] || 0))) {
      worst = { rule, severity: rule.severity, action: rule.action };
    }
  }
  return worst;
}

export const communityService = {
  async getOrCreateAlias(userId, input = {}) {
    return ensureAlias(userId, input);
  },

  async listCategories(lang = 'en') {
    const categories = await models.DiscussionCategories.findAll({
      where: { is_active: true },
      order: [['code', 'ASC']],
    });
    return Promise.all(categories.map(async (category) => ({
      id: category.id,
      code: category.code,
      isActive: category.is_active,
      translation: await pickTranslation(models.DiscussionCategoryTranslations, 'category_id', category.id, lang),
    })));
  },

  async createCategory(input, _actorId) {
    const transaction = await sequelize.transaction();
    try {
      const category = await models.DiscussionCategories.create({
        code: input.code,
        is_active: input.isActive ?? true,
      }, { transaction });
      await saveTranslationRows(models.DiscussionCategoryTranslations, 'category_id', category.id, input.translations, [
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
    const category = await models.DiscussionCategories.findByPk(id);
    if (!category) throw new NotFoundError('Category not found');
    const transaction = await sequelize.transaction();
    try {
      await category.update({
        ...(input.code !== undefined ? { code: input.code } : {}),
        ...(input.isActive !== undefined ? { is_active: input.isActive } : {}),
      }, { transaction });
      await saveTranslationRows(models.DiscussionCategoryTranslations, 'category_id', id, input.translations, [
        'name', 'description',
      ], transaction);
      await transaction.commit();
      return category;
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async deleteCategory(id) {
    const category = await models.DiscussionCategories.findByPk(id);
    if (!category) throw new NotFoundError('Category not found');
    const topics = await models.DiscussionTopics.count({ where: { category_id: id } });
    if (topics) throw new ConflictError('Category has topics and cannot be deleted');
    await sequelize.transaction(async (transaction) => {
      await models.DiscussionCategoryTranslations.destroy({ where: { category_id: id }, transaction });
      await category.destroy({ transaction });
    });
    return { removed: true };
  },

  async listTopics(query = {}) {
    const lang = assertLanguageCode(query.lang);
    const { limit, offset, page } = pagination(query);
    const where = {};
    if (query.status) where.status = query.status;
    else if (!query.includeDrafts) where.status = 'published';
    if (query.categoryId) where.category_id = query.categoryId;
    const result = await models.DiscussionTopics.findAndCountAll({
      where,
      order: [['id', 'DESC']],
      limit,
      offset,
    });
    const data = await Promise.all(result.rows.map(async (topic) => ({
      id: topic.id,
      categoryId: topic.category_id,
      status: topic.status,
      createdBy: topic.created_by,
      createdAt: topic.created_at,
      translation: await pickTranslation(models.DiscussionTopicTranslations, 'topic_id', topic.id, lang),
    })));
    return { data, meta: { page, limit, total: result.count } };
  },

  async createTopic(input, actorId) {
    const category = await models.DiscussionCategories.findByPk(input.categoryId);
    if (!category) throw new NotFoundError('Category not found');
    const transaction = await sequelize.transaction();
    try {
      const topic = await models.DiscussionTopics.create({
        category_id: input.categoryId,
        status: input.status || 'draft',
        created_by: actorId,
        created_at: now(),
      }, { transaction });
      await saveTranslationRows(models.DiscussionTopicTranslations, 'topic_id', topic.id, input.translations, [
        'title', 'context_text', 'discussion_question',
      ], transaction);
      await transaction.commit();
      return this.getTopic(topic.id, { lang: 'en', includeUnpublished: true });
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async getTopic(id, { lang = 'en', includeUnpublished = false } = {}) {
    const topic = await models.DiscussionTopics.findByPk(id);
    if (!topic || (!includeUnpublished && topic.status !== 'published')) throw new NotFoundError('Topic not found');
    return {
      id: topic.id,
      categoryId: topic.category_id,
      status: topic.status,
      createdBy: topic.created_by,
      createdAt: topic.created_at,
      translation: await pickTranslation(models.DiscussionTopicTranslations, 'topic_id', id, lang),
    };
  },

  async updateTopic(id, input) {
    const topic = await models.DiscussionTopics.findByPk(id);
    if (!topic) throw new NotFoundError('Topic not found');
    const transaction = await sequelize.transaction();
    try {
      await topic.update({
        ...(input.categoryId !== undefined ? { category_id: input.categoryId } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
      }, { transaction });
      await saveTranslationRows(models.DiscussionTopicTranslations, 'topic_id', id, input.translations, [
        'title', 'context_text', 'discussion_question',
      ], transaction);
      await transaction.commit();
      return this.getTopic(id, { includeUnpublished: true });
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async deleteTopic(id) {
    const topic = await models.DiscussionTopics.findByPk(id);
    if (!topic) throw new NotFoundError('Topic not found');
    const posts = await models.CommunityPosts.count({ where: { topic_id: id } });
    if (posts) throw new ConflictError('Topic has posts and cannot be deleted');
    await sequelize.transaction(async (transaction) => {
      await models.DiscussionTopicTranslations.destroy({ where: { topic_id: id }, transaction });
      await topic.destroy({ transaction });
    });
    return { removed: true };
  },

  async listPosts(query = {}, viewer) {
    const lang = assertLanguageCode(query.lang);
    const { limit, offset, page } = pagination(query);
    const where = {};
    const includeMine = query.mine === 'true' || query.mine === true;
    if (includeMine && viewer?.id) {
      const alias = await models.CommunityAliases.findOne({ where: { user_id: viewer.id } });
      if (!alias) return { data: [], meta: { page, limit, total: 0 } };
      where.alias_id = alias.id;
    } else {
      where.post_status = 'published';
    }
    if (query.status && canModerate(viewer)) where.post_status = query.status;
    if (query.topicId) where.topic_id = query.topicId;
    if (query.search) where.content = { [Op.iLike]: `%${query.search}%` };
    if (query.categoryId || lang) {
      const topicWhere = {};
      if (query.categoryId) topicWhere.category_id = query.categoryId;
      const topics = await models.DiscussionTopics.findAll({ where: topicWhere, attributes: ['id'] });
      let topicIds = topics.map((topic) => topic.id);
      if (lang) {
        const languageId = await getLanguageId(lang).catch(() => null);
        if (languageId) {
          const translated = await models.DiscussionTopicTranslations.findAll({
            where: { topic_id: { [Op.in]: topicIds.length ? topicIds : [0] }, language_id: languageId },
            attributes: ['topic_id'],
          });
          const allowed = new Set(translated.map((row) => row.topic_id));
          if (!topicIds.length) {
            const allTopics = await models.DiscussionTopics.findAll({ attributes: ['id'] });
            topicIds = allTopics.map((topic) => topic.id).filter((id) => allowed.has(id));
          } else {
            topicIds = topicIds.filter((id) => allowed.has(id));
          }
        }
      }
      where.topic_id = { [Op.in]: topicIds.length ? topicIds : [0] };
    }
    const order = query.sort === 'oldest' ? [['created_at', 'ASC']] : [['created_at', 'DESC']];
    const result = await models.CommunityPosts.findAndCountAll({ where, order, limit, offset });
    const data = await Promise.all(result.rows.map((post) => serializePost(post, { viewerId: viewer?.id, lang })));
    return { data, meta: { page, limit, total: result.count } };
  },

  async createPost(user, input) {
    const topic = await models.DiscussionTopics.findByPk(input.topicId);
    if (!topic || topic.status !== 'published') throw new NotFoundError('Published topic not found');
    const alias = await ensureAlias(user.id);
    const flagged = await scanContent(input.content);
    const post = await models.CommunityPosts.create({
      topic_id: input.topicId,
      alias_id: alias.id,
      content: input.content,
      post_status: flagged && flagged.action === 'block' ? 'hidden' : flagged ? 'pending' : 'published',
      created_at: now(),
      updated_at: now(),
    });
    await models.ModerationChecks.create({
      post_id: post.id,
      check_source: 'automated_rule',
      result: flagged ? (flagged.action === 'block' ? 'block' : 'review') : 'allow',
      severity: flagged?.severity || null,
      checked_at: now(),
    });
    return serializePost(post, { viewerId: user.id });
  },

  async _visiblePost(id, viewer) {
    const post = await models.CommunityPosts.findByPk(id);
    if (!post) throw new NotFoundError('Post not found');
    const isAuthor = viewer?.id && post.alias_id
      && (await models.CommunityAliases.findOne({ where: { id: post.alias_id, user_id: viewer.id } }));
    const visible = post.post_status === 'published' || isAuthor || canModerate(viewer);
    if (!visible) throw new NotFoundError('Post not found');
    return { post, isAuthor: Boolean(isAuthor) };
  },

  async getPost(id, viewer, lang = 'en') {
    const { post } = await this._visiblePost(id, viewer);
    return serializePost(post, { viewerId: viewer?.id, lang });
  },

  async updatePost(id, user, input) {
    const { post, isAuthor } = await this._visiblePost(id, user);
    if (!isAuthor && !canModerate(user)) throw new AuthorizationError('Only the author can edit this post');
    if (post.post_status === 'removed') throw new ConflictError('Removed posts cannot be edited');
    const transaction = await sequelize.transaction();
    try {
      const flagged = input.content !== undefined ? await scanContent(input.content) : null;
      await post.update({
        ...(input.content !== undefined ? { content: input.content } : {}),
        ...(input.topicId !== undefined ? { topic_id: input.topicId } : {}),
        post_status: isAuthor && input.content !== undefined ? (flagged ? 'pending' : 'published') : post.post_status,
        updated_at: now(),
      }, { transaction });
      if (flagged) {
        await models.ModerationChecks.create({
          post_id: post.id,
          check_source: 'automated_rule',
          result: flagged.action === 'block' ? 'block' : 'review',
          severity: flagged.severity,
          checked_at: now(),
        }, { transaction });
      }
      await transaction.commit();
      return serializePost(post, { viewerId: user.id });
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async deletePost(id, user) {
    const { post, isAuthor } = await this._visiblePost(id, user);
    if (!isAuthor && !canModerate(user)) throw new AuthorizationError('Only the author can delete this post');
    await post.update({ post_status: 'removed', updated_at: now() });
    return { removed: true };
  },

  async listComments(postId, query = {}, viewer) {
    const { post } = await this._visiblePost(postId, viewer);
    const lang = assertLanguageCode(query.lang);
    const { limit, offset, page } = pagination(query);
    const where = { post_id: post.id };
    if (!canModerate(viewer)) {
      const alias = viewer?.id ? await models.CommunityAliases.findOne({ where: { user_id: viewer.id } }) : null;
      where.comment_status = 'published';
      if (query.mine === 'true' && alias) {
        where[Op.or] = [{ comment_status: 'published' }, { alias_id: alias.id }];
      }
    } else if (query.status) {
      where.comment_status = query.status;
    }
    const result = await models.CommunityComments.findAndCountAll({
      where,
      order: [['created_at', 'ASC']],
      limit,
      offset,
    });
    const data = await Promise.all(result.rows.map((comment) => serializeComment(comment, { viewerId: viewer?.id, lang })));
    return { data, meta: { page, limit, total: result.count } };
  },

  async _visibleComment(id, viewer) {
    const comment = await models.CommunityComments.findByPk(id);
    if (!comment) throw new NotFoundError('Comment not found');
    const post = await models.CommunityPosts.findByPk(comment.post_id);
    const alias = viewer?.id ? await models.CommunityAliases.findOne({ where: { id: comment.alias_id, user_id: viewer.id } }) : null;
    const visible = comment.comment_status === 'published'
      || alias
      || canModerate(viewer)
      || (post && post.post_status === 'published' && canModerate(viewer));
    if (!visible) throw new NotFoundError('Comment not found');
    return { comment, post, isAuthor: Boolean(alias) };
  },

  async createComment(user, postId, input) {
    const { post } = await this._visiblePost(postId, user);
    if (post.post_status !== 'published' && !canModerate(user)) throw new ConflictError('Comments are only allowed on published posts');
    if (input.parentCommentId) {
      const parent = await models.CommunityComments.findOne({
        where: { id: input.parentCommentId, post_id: post.id },
      });
      if (!parent) throw new ValidationError([{ path: 'parentCommentId', message: 'Parent comment does not belong to this post' }]);
      if (parent.parent_comment_id) throw new ValidationError([{ path: 'parentCommentId', message: 'Replies can only nest one level deep' }]);
    }
    const alias = await ensureAlias(user.id);
    const flagged = await scanContent(input.content);
    const comment = await models.CommunityComments.create({
      post_id: post.id,
      parent_comment_id: input.parentCommentId || null,
      alias_id: alias.id,
      content: input.content,
      comment_status: flagged && flagged.action === 'block' ? 'hidden' : flagged ? 'pending' : 'published',
      created_at: now(),
      updated_at: now(),
    });
    await models.ModerationChecks.create({
      comment_id: comment.id,
      check_source: 'automated_rule',
      result: flagged ? (flagged.action === 'block' ? 'block' : 'review') : 'allow',
      severity: flagged?.severity || null,
      checked_at: now(),
    });
    return serializeComment(comment, { viewerId: user.id });
  },

  async updateComment(id, user, input) {
    const { comment, isAuthor } = await this._visibleComment(id, user);
    if (!isAuthor && !canModerate(user)) throw new AuthorizationError('Only the author can edit this comment');
    if (comment.comment_status === 'removed') throw new ConflictError('Removed comments cannot be edited');
    const flagged = await scanContent(input.content);
    await comment.update({
      content: input.content,
      comment_status: isAuthor ? (flagged ? 'pending' : 'published') : comment.comment_status,
      updated_at: now(),
    });
    if (flagged) {
      await models.ModerationChecks.create({
        comment_id: comment.id,
        check_source: 'automated_rule',
        result: flagged.action === 'block' ? 'block' : 'review',
        severity: flagged.severity,
        checked_at: now(),
      });
    }
    return serializeComment(comment, { viewerId: user.id });
  },

  async deleteComment(id, user) {
    const { comment, isAuthor } = await this._visibleComment(id, user);
    if (!isAuthor && !canModerate(user)) throw new AuthorizationError('Only the author can delete this comment');
    // Replies are removed with their parent to avoid orphaned threads.
    await sequelize.transaction(async (transaction) => {
      await models.CommunityComments.update(
        { comment_status: 'removed', updated_at: now() },
        { where: { parent_comment_id: comment.id }, transaction },
      );
      await comment.update({ comment_status: 'removed', updated_at: now() }, { transaction });
    });
    return { removed: true };
  },

  async _react(model, foreignKey, targetId, user, reactionType, _lang) {
    if (!POST_REACTION_TYPES.includes(reactionType)) {
      throw new ValidationError([{ path: 'reactionType', message: `Must be one of: ${POST_REACTION_TYPES.join(', ')}` }]);
    }
    const existing = await model.findOne({ where: { [foreignKey]: targetId, user_id: user.id } });
    if (existing) {
      if (existing.reaction_type === reactionType) {
        await existing.destroy();
        return { reaction: null, removed: true };
      }
      await existing.update({ reaction_type: reactionType });
      return { reaction: reactionType, removed: false };
    }
    await model.create({ [foreignKey]: targetId, user_id: user.id, reaction_type: reactionType, created_at: now() });
    return { reaction: reactionType, removed: false };
  },

  reactToPost(postId, user, reactionType) {
    return this._react(models.PostReactions, 'post_id', postId, user, reactionType);
  },

  removePostReaction(postId, user) {
    return models.PostReactions.destroy({ where: { post_id: postId, user_id: user.id } }).then((removed) => ({ removed: removed > 0 }));
  },

  reactToComment(commentId, user, reactionType) {
    return this._react(models.CommentReactions, 'comment_id', commentId, user, reactionType);
  },

  removeCommentReaction(commentId, user) {
    return models.CommentReactions.destroy({ where: { comment_id: commentId, user_id: user.id } }).then((removed) => ({ removed: removed > 0 }));
  },

  async listReportReasons(lang = 'en') {
    const reasons = await models.ReportReasons.findAll({ where: { is_active: true }, order: [['code', 'ASC']] });
    return Promise.all(reasons.map(async (reason) => ({
      id: reason.id,
      code: reason.code,
      translation: await pickTranslation(models.ReportReasonTranslations, 'reason_id', reason.id, lang),
    })));
  },

  async reportContent(user, input) {
    const hasPost = Boolean(input.postId);
    const hasComment = Boolean(input.commentId);
    if (hasPost === hasComment) {
      throw new ValidationError([{ path: 'postId', message: 'Provide exactly one of postId or commentId' }]);
    }
    const reason = await models.ReportReasons.findOne({ where: { id: input.reasonId, is_active: true } });
    if (!reason) throw new NotFoundError('Report reason not found');
    if (input.postId) await this._visiblePost(input.postId, user);
    if (input.commentId) await this._visibleComment(input.commentId, user);
    const targetWhere = input.postId ? { post_id: input.postId, comment_id: null } : { comment_id: input.commentId, post_id: null };
    const duplicate = await models.CommunityReports.findOne({
      where: { reporter_user_id: user.id, ...targetWhere, report_status: { [Op.in]: ['open', 'reviewing'] } },
    });
    if (duplicate) throw new ConflictError('An open report already exists for this content');
    const report = await models.CommunityReports.create({
      reporter_user_id: user.id,
      post_id: input.postId || null,
      comment_id: input.commentId || null,
      reason_id: input.reasonId,
      details: input.details || null,
      report_status: 'open',
      created_at: now(),
    });
    return { id: report.id, reportStatus: report.report_status, createdAt: report.created_at };
  },

  async myReports(user, query = {}) {
    const { limit, offset, page } = pagination(query);
    const result = await models.CommunityReports.findAndCountAll({
      where: { reporter_user_id: user.id },
      order: [['created_at', 'DESC']],
      limit,
      offset,
    });
    return { data: result.rows, meta: { page, limit, total: result.count } };
  },
};
