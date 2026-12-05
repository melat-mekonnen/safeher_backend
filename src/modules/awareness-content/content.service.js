import { Op } from 'sequelize';
import { models } from '../../database/model-registry.js';
import { NotFoundError, ConflictError, ValidationError } from '../../shared/errors/app-errors.js';
import { pagination } from '../../shared/utils/http-response.js';

const now = () => new Date();
const languageCode = (query) => {
  if (query.lang && !['en', 'am', 'om'].includes(query.lang)) {
    throw new ValidationError([{ path: 'lang', message: 'Language must be en, am, or om' }]);
  }
  return query.lang || 'en';
};

async function languageId(code) {
  const language = await models.Languages.findOne({ where: { code, is_active: true } });
  if (!language) throw new NotFoundError(`Language '${code}' is not configured`);
  return language.id;
}

async function translationsFor(translationModel, foreignKey, id, lang, fields) {
  const selectedId = await languageId(lang);
  const englishId = lang === 'en' ? selectedId : await languageId('en');
  const result = await translationModel.findAll({
    where: { [foreignKey]: id, language_id: { [Op.in]: [selectedId, englishId] } },
  });
  const selected = result.find((row) => row.language_id === selectedId);
  const fallback = result.find((row) => row.language_id === englishId);
  const value = selected || fallback;
  return value ? Object.fromEntries(fields.map((field) => [field, value[field]])) : null;
}

async function saveTranslations(model, foreignKey, ownerId, translations, fields, transaction) {
  for (const translation of translations || []) {
    const language = await models.Languages.findOne({
      where: { code: translation.languageCode, is_active: true },
      transaction,
    });
    if (!language || !['en', 'am', 'om'].includes(translation.languageCode)) {
      throw new ValidationError([{ path: 'translations.languageCode', message: 'Unsupported language' }]);
    }
    const values = { [foreignKey]: ownerId, language_id: language.id };
    for (const field of fields) if (translation[field] !== undefined) values[field] = translation[field];
    await model.upsert(values, { transaction });
  }
}

function activeWindowWhere() {
  const current = now();
  return {
    [Op.and]: [
      { [Op.or]: [{ starts_at: null }, { starts_at: { [Op.lte]: current } }] },
      { [Op.or]: [{ ends_at: null }, { ends_at: { [Op.gte]: current } }] },
    ],
  };
}

export const contentService = {
  async homepage(query) {
    const lang = languageCode(query);
    const [banners, featuredLessons, categories, modules, languages] = await Promise.all([
      models.HomepageBanners.findAll({
        where: { status: 'published', ...activeWindowWhere() },
        order: [['sequence_no', 'ASC']],
      }),
      models.HomepageFeaturedLessons.findAll({
        where: activeWindowWhere(),
        include: [{
          model: models.Lessons,
          as: 'lesson',
          required: true,
          where: { status: 'published' },
          include: [{
            model: models.LearningModules,
            as: 'module',
            required: true,
            where: { status: 'published' },
          }],
        }],
        order: [['sequence_no', 'ASC']],
      }),
      models.ContentCategories.findAll({ where: { is_active: true }, order: [['sort_order', 'ASC']] }),
      models.LearningModules.findAll({ where: { status: 'published' }, order: [['published_at', 'DESC']], limit: 6 }),
      models.Languages.findAll({ where: { is_active: true }, attributes: ['code', 'name', 'native_name'], order: [['code', 'ASC']] }),
    ]);

    const localizedBanners = await Promise.all(banners.map(async (banner) => ({
      ...banner.get({ plain: true }),
      translation: await translationsFor(models.HomepageBannerTranslations, 'banner_id', banner.id, lang, [
        'headline', 'body', 'call_to_action_label', 'call_to_action_url',
      ]),
    })));
    const localizedFeatured = await Promise.all(featuredLessons.map(async (entry) => {
      const lesson = entry.lesson;
      return {
        id: entry.id,
        sequence_no: entry.sequence_no,
        lesson: {
          ...lesson.get({ plain: true }),
          translation: await translationsFor(models.LessonTranslations, 'lesson_id', lesson.id, lang, [
            'title', 'learning_objective', 'summary',
          ]),
        },
      };
    }));
    const localizedCategories = await Promise.all(categories.map(async (category) => ({
      ...category.get({ plain: true }),
      translation: await translationsFor(models.ContentCategoryTranslations, 'category_id', category.id, lang, ['name', 'description']),
    })));
    const localizedModules = await Promise.all(modules.map(async (module) => ({
      ...module.get({ plain: true }),
      translation: await translationsFor(models.LearningModuleTranslations, 'module_id', module.id, lang, ['title', 'summary']),
    })));
    return { language: lang, banners: localizedBanners, featuredLessons: localizedFeatured, categories: localizedCategories, modules: localizedModules, supportedLanguages: languages };
  },

  async listBanners(query) {
    const { limit, offset, page } = pagination(query);
    const where = query.public ? { status: 'published', ...activeWindowWhere() } : {};
    const result = await models.HomepageBanners.findAndCountAll({
      where,
      order: [['sequence_no', 'ASC']],
      limit,
      offset,
    });
    const data = await Promise.all(result.rows.map(async (row) => ({
      ...row.get({ plain: true }),
      translation: await translationsFor(models.HomepageBannerTranslations, 'banner_id', row.id, languageCode(query), [
        'headline', 'body', 'call_to_action_label', 'call_to_action_url',
      ]),
    })));
    return { data, meta: { page, limit, total: result.count } };
  },

  async getBanner(id, lang = 'en', publicOnly = false) {
    const banner = await models.HomepageBanners.findOne({
      where: { id, ...(publicOnly ? { status: 'published', ...activeWindowWhere() } : {}) },
    });
    if (!banner) throw new NotFoundError('Banner not found');
    return {
      ...banner.get({ plain: true }),
      translation: await translationsFor(models.HomepageBannerTranslations, 'banner_id', id, lang, [
        'headline', 'body', 'call_to_action_label', 'call_to_action_url',
      ]),
    };
  },

  async createBanner(input, actorId) {
    const banner = await models.HomepageBanners.create({
      code: input.code,
      status: input.status || 'draft',
      sequence_no: input.sequenceNo ?? 0,
      starts_at: input.startsAt || null,
      ends_at: input.endsAt || null,
      desktop_image_file_id: input.desktopImageFileId || null,
      mobile_image_file_id: input.mobileImageFileId || null,
      created_by: actorId,
      created_at: now(),
    });
    await saveTranslations(models.HomepageBannerTranslations, 'banner_id', banner.id, input.translations, [
      'headline', 'body', 'call_to_action_label', 'call_to_action_url',
    ]);
    return this.getBanner(banner.id);
  },

  async updateBanner(id, input) {
    const banner = await models.HomepageBanners.findByPk(id);
    if (!banner) throw new NotFoundError('Banner not found');
    const values = {
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.sequenceNo !== undefined ? { sequence_no: input.sequenceNo } : {}),
      ...(input.startsAt !== undefined ? { starts_at: input.startsAt } : {}),
      ...(input.endsAt !== undefined ? { ends_at: input.endsAt } : {}),
      ...(input.desktopImageFileId !== undefined ? { desktop_image_file_id: input.desktopImageFileId } : {}),
      ...(input.mobileImageFileId !== undefined ? { mobile_image_file_id: input.mobileImageFileId } : {}),
      updated_at: now(),
    };
    await banner.update(values);
    if (input.translations) await saveTranslations(models.HomepageBannerTranslations, 'banner_id', id, input.translations, [
      'headline', 'body', 'call_to_action_label', 'call_to_action_url',
    ]);
    return this.getBanner(id);
  },

  async archiveBanner(id) {
    const banner = await models.HomepageBanners.findByPk(id);
    if (!banner) throw new NotFoundError('Banner not found');
    await banner.update({ status: 'archived', updated_at: now() });
    return { archived: true };
  },

  async listFeatured(query) {
    const { limit, offset, page } = pagination(query);
    const result = await models.HomepageFeaturedLessons.findAndCountAll({
      where: query.public ? activeWindowWhere() : {},
      include: [{
        model: models.Lessons,
        as: 'lesson',
        required: true,
        where: query.public ? { status: 'published' } : {},
        include: query.public ? [{
          model: models.LearningModules,
          as: 'module',
          required: true,
          where: { status: 'published' },
        }] : [],
      }],
      order: [['sequence_no', 'ASC']],
      limit,
      offset,
    });
    return { data: result.rows, meta: { page, limit, total: result.count } };
  },

  async createFeatured(input, actorId) {
    const lesson = await models.Lessons.findByPk(input.lessonId, {
      include: input.publicOnly ? [{
        model: models.LearningModules,
        as: 'module',
        required: true,
        where: { status: 'published' },
      }] : [],
    });
    if (!lesson || (input.publicOnly && lesson.status !== 'published')) throw new NotFoundError('Eligible lesson not found');
    return models.HomepageFeaturedLessons.create({
      lesson_id: input.lessonId,
      sequence_no: input.sequenceNo ?? 0,
      starts_at: input.startsAt || null,
      ends_at: input.endsAt || null,
      created_by: actorId,
      created_at: now(),
    });
  },

  async updateFeatured(id, input) {
    const featured = await models.HomepageFeaturedLessons.findByPk(id);
    if (!featured) throw new NotFoundError('Featured lesson not found');
    if (input.lessonId !== undefined) {
      const lesson = await models.Lessons.findByPk(input.lessonId);
      if (!lesson) throw new NotFoundError('Lesson not found');
      featured.lesson_id = input.lessonId;
    }
    for (const [source, target] of [['sequenceNo', 'sequence_no'], ['startsAt', 'starts_at'], ['endsAt', 'ends_at']]) {
      if (input[source] !== undefined) featured[target] = input[source];
    }
    await featured.save();
    return featured;
  },

  async removeFeatured(id) {
    const count = await models.HomepageFeaturedLessons.destroy({ where: { id } });
    if (!count) throw new NotFoundError('Featured lesson not found');
    return { removed: true };
  },

  async listCategories(query) {
    const { limit, offset, page } = pagination(query);
    const result = await models.ContentCategories.findAndCountAll({
      where: query.includeInactive ? {} : { is_active: true },
      order: [['sort_order', 'ASC']],
      limit,
      offset,
    });
    const data = await Promise.all(result.rows.map(async (row) => ({
      ...row.get({ plain: true }),
      translation: await translationsFor(models.ContentCategoryTranslations, 'category_id', row.id, languageCode(query), ['name', 'description']),
    })));
    return { data, meta: { page, limit, total: result.count } };
  },

  async getCategory(id, lang = 'en', publicOnly = false) {
    const category = await models.ContentCategories.findByPk(id);
    if (!category || (publicOnly && !category.is_active)) throw new NotFoundError('Category not found');
    return { ...category.get({ plain: true }), translation: await translationsFor(models.ContentCategoryTranslations, 'category_id', id, lang, ['name', 'description']) };
  },

  async createCategory(input) {
    const transaction = await models.ContentCategories.sequelize.transaction();
    try {
      const category = await models.ContentCategories.create({
        code: input.code,
        sort_order: input.sortOrder ?? 0,
        is_active: input.isActive ?? true,
      }, { transaction });
      await saveTranslations(models.ContentCategoryTranslations, 'category_id', category.id, input.translations, ['name', 'description'], transaction);
      await transaction.commit();
      return this.getCategory(category.id);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async updateCategory(id, input) {
    const category = await models.ContentCategories.findByPk(id);
    if (!category) throw new NotFoundError('Category not found');
    if (input.translations) {
      const transaction = await models.ContentCategories.sequelize.transaction();
      try {
        if (input.sortOrder !== undefined || input.isActive !== undefined) {
          await category.update({
            ...(input.sortOrder !== undefined ? { sort_order: input.sortOrder } : {}),
            ...(input.isActive !== undefined ? { is_active: input.isActive } : {}),
          }, { transaction });
        }
        await saveTranslations(models.ContentCategoryTranslations, 'category_id', id, input.translations, ['name', 'description'], transaction);
        await transaction.commit();
      } catch (error) {
        await transaction.rollback();
        throw error;
      }
    } else {
      await category.update({
        ...(input.sortOrder !== undefined ? { sort_order: input.sortOrder } : {}),
        ...(input.isActive !== undefined ? { is_active: input.isActive } : {}),
      });
    }
    return this.getCategory(id);
  },

  async deleteCategory(id) {
    const count = await models.LearningModules.count({ where: { category_id: id } });
    if (count) throw new ConflictError('Category is in use and cannot be deleted');
    const removed = await models.ContentCategories.destroy({ where: { id } });
    if (!removed) throw new NotFoundError('Category not found');
    return { removed: true };
  },

  async listModules(query) {
    const { limit, offset, page } = pagination(query);
    const where = query.includeDrafts ? {} : { status: 'published' };
    if (query.categoryId) where.category_id = query.categoryId;
    if (query.search) where.slug = { [Op.iLike]: `%${query.search}%` };
    const result = await models.LearningModules.findAndCountAll({ where, order: [['published_at', 'DESC']], limit, offset });
    const data = await Promise.all(result.rows.map(async (row) => ({
      ...row.get({ plain: true }),
      translation: await translationsFor(models.LearningModuleTranslations, 'module_id', row.id, languageCode(query), ['title', 'summary']),
    })));
    return { data, meta: { page, limit, total: result.count } };
  },

  async getModule(id, query = {}) {
    const module = await models.LearningModules.findByPk(id);
    if (!module || (query.public && module.status !== 'published')) throw new NotFoundError('Learning module not found');
    const lessons = await models.Lessons.findAll({
      where: { module_id: id, ...(query.public ? { status: 'published' } : {}) },
      order: [['sequence_no', 'ASC']],
    });
    return {
      ...module.get({ plain: true }),
      translation: await translationsFor(models.LearningModuleTranslations, 'module_id', id, languageCode(query), ['title', 'summary']),
      lessons: await Promise.all(lessons.map(async (lesson) => ({
        ...lesson.get({ plain: true }),
        translation: await translationsFor(models.LessonTranslations, 'lesson_id', lesson.id, languageCode(query), ['title', 'learning_objective', 'summary']),
      }))),
    };
  },

  async createModule(input, actorId) {
    const transaction = await models.LearningModules.sequelize.transaction();
    try {
      const module = await models.LearningModules.create({
        category_id: input.categoryId,
        slug: input.slug,
        status: 'draft',
        created_by: actorId,
        created_at: now(),
      }, { transaction });
      await saveTranslations(models.LearningModuleTranslations, 'module_id', module.id, input.translations, ['title', 'summary'], transaction);
      await transaction.commit();
      return this.getModule(module.id);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async updateModule(id, input) {
    const module = await models.LearningModules.findByPk(id);
    if (!module) throw new NotFoundError('Learning module not found');
    const transaction = await models.LearningModules.sequelize.transaction();
    try {
      await module.update({
        ...(input.categoryId !== undefined ? { category_id: input.categoryId } : {}),
        ...(input.slug !== undefined ? { slug: input.slug } : {}),
        ...(input.status !== undefined ? {
          status: input.status,
          ...(input.status === 'published' ? { published_at: now() } : {}),
        } : {}),
        updated_at: now(),
      }, { transaction });
      if (input.translations) await saveTranslations(models.LearningModuleTranslations, 'module_id', id, input.translations, ['title', 'summary'], transaction);
      await transaction.commit();
      return this.getModule(id);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async archiveModule(id) {
    const module = await models.LearningModules.findByPk(id);
    if (!module) throw new NotFoundError('Learning module not found');
    await module.update({ status: 'archived', updated_at: now() });
    return { archived: true };
  },

  async listLessons(query) {
    const { limit, offset, page } = pagination(query);
    const where = query.includeDrafts ? {} : { status: 'published' };
    if (query.moduleId) where.module_id = query.moduleId;
    if (query.search) {
      const translations = await models.LessonTranslations.findAll({
        where: { title: { [Op.iLike]: `%${query.search}%` } },
        attributes: ['lesson_id'],
      });
      where.id = { [Op.in]: translations.map((item) => item.lesson_id) };
    }
    const result = await models.Lessons.findAndCountAll({ where, order: [['module_id', 'ASC'], ['sequence_no', 'ASC']], limit, offset });
    return {
      data: await Promise.all(result.rows.map(async (row) => ({
        ...row.get({ plain: true }),
        translation: await translationsFor(models.LessonTranslations, 'lesson_id', row.id, languageCode(query), ['title', 'learning_objective', 'body', 'summary']),
      }))),
      meta: { page, limit, total: result.count },
    };
  },

  async getLesson(id, query = {}) {
    const lesson = await models.Lessons.findByPk(id);
    if (!lesson || (query.public && lesson.status !== 'published')) throw new NotFoundError('Lesson not found');
    const [media, quiz, scenarios] = await Promise.all([
      models.LessonMedia.findAll({ where: { lesson_id: id, ...(query.lang ? { [Op.or]: [{ language_id: await languageId(languageCode(query)) }, { language_id: null }] } : {}) }, order: [['sequence_no', 'ASC']] }),
      models.Quizzes.findOne({ where: { lesson_id: id, ...(query.public ? { status: 'published' } : {}) } }),
      models.LearningScenarios.findAll({ where: { lesson_id: id, ...(query.public ? { status: 'published' } : {}) } }),
    ]);
    return {
      ...lesson.get({ plain: true }),
      translation: await translationsFor(models.LessonTranslations, 'lesson_id', id, languageCode(query), ['title', 'learning_objective', 'body', 'summary']),
      media,
      quiz: quiz ? { id: quiz.id, lesson_id: quiz.lesson_id, status: quiz.status, passing_score: quiz.passing_score } : null,
      scenarios,
    };
  },

  async createLesson(input) {
    const transaction = await models.Lessons.sequelize.transaction();
    try {
      const lesson = await models.Lessons.create({
        module_id: input.moduleId,
        sequence_no: input.sequenceNo,
        estimated_minutes: input.estimatedMinutes || null,
        status: 'draft',
        created_at: now(),
      }, { transaction });
      await saveTranslations(models.LessonTranslations, 'lesson_id', lesson.id, input.translations, [
        'title', 'learning_objective', 'body', 'summary',
      ], transaction);
      for (const media of input.media || []) {
        if (media.externalUrl) {
          let url;
          try { url = new URL(media.externalUrl); } catch { throw new ValidationError([{ path: 'media.externalUrl', message: 'Invalid URL' }]); }
          if (!['https:', 'http:'].includes(url.protocol)) throw new ValidationError([{ path: 'media.externalUrl', message: 'Only HTTP(S) URLs are allowed' }]);
        }
        await models.LessonMedia.create({
          lesson_id: lesson.id,
          language_id: media.languageCode ? await languageId(media.languageCode) : null,
          media_type: media.mediaType,
          title: media.title || null,
          external_url: media.externalUrl || null,
          file_id: media.fileId || null,
          transcript_file_id: media.transcriptFileId || null,
          sequence_no: media.sequenceNo ?? 0,
          created_at: now(),
        }, { transaction });
      }
      await transaction.commit();
      return this.getLesson(lesson.id);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async updateLesson(id, input) {
    const lesson = await models.Lessons.findByPk(id);
    if (!lesson) throw new NotFoundError('Lesson not found');
    const transaction = await models.Lessons.sequelize.transaction();
    try {
      await lesson.update({
        ...(input.moduleId !== undefined ? { module_id: input.moduleId } : {}),
        ...(input.sequenceNo !== undefined ? { sequence_no: input.sequenceNo } : {}),
        ...(input.estimatedMinutes !== undefined ? { estimated_minutes: input.estimatedMinutes } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        updated_at: now(),
      }, { transaction });
      if (input.translations) await saveTranslations(models.LessonTranslations, 'lesson_id', id, input.translations, [
        'title', 'learning_objective', 'body', 'summary',
      ], transaction);
      await transaction.commit();
      return this.getLesson(id);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async archiveLesson(id) {
    const lesson = await models.Lessons.findByPk(id);
    if (!lesson) throw new NotFoundError('Lesson not found');
    await lesson.update({ status: 'archived', updated_at: now() });
    return { archived: true };
  },
};
