import { Op } from 'sequelize';
import { models } from '../../database/model-registry.js';
import { NotFoundError, ValidationError } from '../../shared/errors/app-errors.js';
import { pagination } from '../../shared/utils/http-response.js';

const PACK_STATUSES = ['draft', 'published', 'archived'];
const DOWNLOAD_STATUSES = ['queued', 'downloading', 'ready', 'synced', 'failed'];
const SYNC_DIRECTIONS = ['upload', 'download', 'both'];

async function resolveLanguageId(languageCode) {
  const code = languageCode || 'en';
  const language = await models.Languages.findOne({ where: { code, is_active: true } });
  if (!language) throw new ValidationError([{ path: 'languageCode', message: 'Unsupported language code' }]);
  return language.id;
}

async function packWithDetails(id) {
  const pack = await models.OfflinePacks.findByPk(id, {
    include: [
      { model: models.OfflinePackTranslations, as: 'offlinePackTranslationsViaPackId' },
      {
        model: models.OfflinePackLessons,
        as: 'offlinePackLessonsViaPackId',
        include: [{ model: models.Lessons, as: 'lesson', attributes: ['id', 'status'] }],
      },
    ],
  });
  if (!pack) throw new NotFoundError('Offline pack not found');
  return pack;
}

export const offlineService = {
  async listPacks(query = {}, { includeUnpublished = false, userId = null } = {}) {
    const { limit, offset, page } = pagination(query);
    const where = {};
    if (!includeUnpublished) where.status = 'published';
    if (query.status && PACK_STATUSES.includes(query.status)) where.status = query.status;
    if (query.q) where.code = { [Op.iLike]: `%${query.q}%` };
    const result = await models.OfflinePacks.findAndCountAll({
      where,
      include: [{ model: models.OfflinePackTranslations, as: 'offlinePackTranslationsViaPackId' }],
      order: [['created_at', 'DESC']],
      limit,
      offset,
    });
    let downloads = new Map();
    if (userId) {
      const rows = await models.UserOfflinePackDownloads.findAll({
        where: { user_id: userId, pack_id: { [Op.in]: result.rows.map((row) => row.id) } },
      });
      downloads = new Map(rows.map((row) => [row.pack_id, row.get({ plain: true })]));
    }
    const data = result.rows.map((row) => {
      const plain = row.get({ plain: true });
      plain.download = downloads.get(row.id) || null;
      return plain;
    });
    return { data, meta: { page, limit, total: result.count } };
  },

  async getPack(id, userId = null) {
    const pack = await packWithDetails(id);
    const plain = pack.get({ plain: true });
    plain.download = userId
      ? (await models.UserOfflinePackDownloads.findOne({ where: { user_id: userId, pack_id: id } }))?.get({ plain: true }) || null
      : null;
    return plain;
  },

  async createPack(data, actorId) {
    if (!data.code) throw new ValidationError([{ path: 'code', message: 'code is required' }]);
    const pack = await models.OfflinePacks.create({
      code: data.code,
      status: PACK_STATUSES.includes(data.status) ? data.status : 'draft',
      created_by: actorId || null,
      created_at: new Date(),
    });
    if (Array.isArray(data.translations)) {
      for (const translation of data.translations) {
        const languageId = await resolveLanguageId(translation.languageCode);
        await models.OfflinePackTranslations.create({
          pack_id: pack.id,
          language_id: languageId,
          title: translation.title || null,
          description: translation.description || null,
        });
      }
    }
    if (Array.isArray(data.lessonIds)) {
      await models.OfflinePackLessons.bulkCreate(
        data.lessonIds.map((lessonId, index) => ({ pack_id: pack.id, lesson_id: lessonId, sequence_no: index + 1 })),
      );
    }
    return packWithDetails(pack.id);
  },

  async updatePack(id, data) {
    const pack = await models.OfflinePacks.findByPk(id);
    if (!pack) throw new NotFoundError('Offline pack not found');
    const updates = {};
    if (data.code !== undefined) updates.code = data.code;
    if (data.status !== undefined) {
      if (!PACK_STATUSES.includes(data.status)) throw new ValidationError([{ path: 'status', message: 'Invalid pack status' }]);
      updates.status = data.status;
    }
    await pack.update(updates);
    return packWithDetails(id);
  },

  async upsertTranslation(packId, data) {
    const pack = await models.OfflinePacks.findByPk(packId);
    if (!pack) throw new NotFoundError('Offline pack not found');
    const languageId = await resolveLanguageId(data.languageCode);
    const [translation] = await models.OfflinePackTranslations.findOrCreate({
      where: { pack_id: packId, language_id: languageId },
      defaults: { title: data.title || null, description: data.description || null },
    });
    await translation.update({
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
    });
    return translation;
  },

  async setLessons(packId, lessonIds) {
    const pack = await models.OfflinePacks.findByPk(packId);
    if (!pack) throw new NotFoundError('Offline pack not found');
    await models.OfflinePackLessons.destroy({ where: { pack_id: packId } });
    if (lessonIds?.length) {
      await models.OfflinePackLessons.bulkCreate(
        lessonIds.map((lessonId, index) => ({ pack_id: packId, lesson_id: lessonId, sequence_no: index + 1 })),
      );
    }
    return packWithDetails(packId);
  },

  async download(userId, packId) {
    const pack = await models.OfflinePacks.findByPk(packId);
    if (!pack || pack.status !== 'published') throw new NotFoundError('Offline pack not found');
    const [download] = await models.UserOfflinePackDownloads.findOrCreate({
      where: { user_id: userId, pack_id: packId },
      defaults: {
        download_status: 'downloading',
        content_version: 1,
        downloaded_at: null,
        last_synced_at: null,
      },
    });
    await download.update({ download_status: 'ready', downloaded_at: new Date(), last_error: null });
    return download;
  },

  async listDownloads(userId) {
    const rows = await models.UserOfflinePackDownloads.findAll({
      where: { user_id: userId },
      include: [{ model: models.OfflinePacks, as: 'pack' }],
      order: [['downloaded_at', 'DESC']],
    });
    return rows.map((row) => row.get({ plain: true }));
  },

  async sync(userId, downloadId, payload = {}) {
    const download = await models.UserOfflinePackDownloads.findOne({
      where: { id: downloadId, user_id: userId },
      include: [{ model: models.OfflinePacks, as: 'pack' }],
    });
    if (!download) throw new NotFoundError('Download not found');
    if (!DOWNLOAD_STATUSES.includes(payload.status)) {
      // status is informational only; sync outcome is recorded in the log
    }
    const startedAt = new Date();
    const recordsUploaded = Array.isArray(payload.records) ? payload.records.length : Number(payload.recordsUploaded || 0);
    const log = await models.OfflineSyncLogs.create({
      download_id: download.id,
      sync_direction: SYNC_DIRECTIONS.includes(payload.direction) ? payload.direction : 'both',
      sync_status: 'completed',
      records_uploaded: recordsUploaded,
      records_downloaded: 0,
      started_at: startedAt,
      completed_at: new Date(),
      error_summary: payload.errorSummary || null,
    });
    await download.update({
      download_status: 'synced',
      last_synced_at: new Date(),
      last_error: payload.errorSummary || null,
    });
    return { download: download.get({ plain: true }), syncLog: log.get({ plain: true }) };
  },

  async listSyncLogs(query = {}) {
    const { limit, offset, page } = pagination(query);
    const where = {};
    if (query.downloadId) where.download_id = query.downloadId;
    if (query.syncStatus) where.sync_status = query.syncStatus;
    const result = await models.OfflineSyncLogs.findAndCountAll({
      where,
      include: [{ model: models.UserOfflinePackDownloads, as: 'download' }],
      order: [['started_at', 'DESC']],
      limit,
      offset,
    });
    return { data: result.rows.map((row) => row.get({ plain: true })), meta: { page, limit, total: result.count } };
  },
};
