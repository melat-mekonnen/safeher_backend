import { Op } from 'sequelize';
import { models } from '../../database/model-registry.js';
import { sequelize } from '../../database/sequelize.js';
import { NotFoundError } from '../errors/app-errors.js';
import { LANGUAGES } from '../constants/permissions.js';

export function assertLanguageCode(code) {
  if (code && !LANGUAGES.includes(code)) {
    throw new NotFoundError(`Language '${code}' is not configured`);
  }
  return code || 'en';
}

export async function getLanguageId(code, transaction) {
  const language = await models.Languages.findOne({
    where: { code: assertLanguageCode(code), is_active: true },
    transaction,
  });
  if (!language) throw new NotFoundError(`Language '${code}' is not configured`);
  return language.id;
}

export async function saveTranslationRows(model, foreignKey, foreignId, translations, textFields, transaction) {
  for (const translation of translations || []) {
    const languageId = await getLanguageId(translation.languageCode, transaction);
    const values = { [foreignKey]: foreignId, language_id: languageId };
    for (const field of textFields) {
      if (translation[field] !== undefined) values[field] = translation[field];
    }
    await model.upsert(values, { transaction });
  }
}

// Picks the requested language translation, falling back to English then any available row.
export async function pickTranslation(model, foreignKey, foreignId, lang = 'en', fields = null) {
  const selected = await getLanguageId(lang).catch(() => null);
  const fallback = selected && lang !== 'en' ? await getLanguageId('en').catch(() => null) : selected;
  const languageIds = [...new Set([selected, fallback].filter(Boolean))];
  if (!languageIds.length) return null;
  const where = { [foreignKey]: foreignId, language_id: { [Op.in]: languageIds } };
  const rows = await model.findAll({
    where,
    order: [[sequelize.literal(`CASE WHEN language_id = ${languageIds[0]} THEN 0 ELSE 1 END`), 'ASC']],
    ...(fields ? { attributes: fields } : {}),
  });
  const row = rows[0];
  if (!row) return null;
  const plain = row.get({ plain: true });
  delete plain.id;
  delete plain[foreignKey];
  delete plain.language_id;
  return plain;
}
